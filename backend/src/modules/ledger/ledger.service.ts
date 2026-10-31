import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { AccountType, EntryType } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';


export const SYSTEM_ACCOUNTS = {
    GATEWAY_CLEARING: 'ACC_GATEWAY_CLEARING', // Tiền cổng thanh toán đang giữ (Tài sản)
    MERCHANT_REVENUE: 'ACC_MERCHANT_REVENUE', // Doanh thu thực nhận của Shop (Doanh thu)
    GATEWAY_FEE: 'ACC_GATEWAY_FEE',           // Phí dịch vụ trả cho cổng (Chi phí)
};

@Injectable()
export class LedgerService implements OnModuleInit {
    private readonly logger = new Logger(LedgerService.name);
    constructor(private readonly prisma: PrismaService) { }
    async onModuleInit() {
        const defaultAccounts = [
            {
                code: SYSTEM_ACCOUNTS.GATEWAY_CLEARING,
                name: 'Tài khoản Tiền gửi Cổng thanh toán',
                type: AccountType.ASSET,
            },
            {
                code: SYSTEM_ACCOUNTS.MERCHANT_REVENUE,
                name: 'Tài khoản Doanh thu Bán hàng',
                type: AccountType.REVENUE,
            },
            {
                code: SYSTEM_ACCOUNTS.GATEWAY_FEE,
                name: 'Tài khoản Chi phí Dịch vụ Cổng',
                type: AccountType.EXPENSE,
            },
        ];
        for (const acc of defaultAccounts) {
            await this.prisma.ledgerAccount.upsert({
                where: { code: acc.code },
                update: {},
                create: acc,
            });
        }
        this.logger.log('✅ Đã khởi tạo các tài khoản Sổ cái kế toán mặc định!');
    }

    // 1. Ghi nhận bút toán kép khi thanh toán thành công 
    async recordPaymentSuccess(params: {
        transactionId: string;
        grossAmount: number; // Tổng tiền khách trả (VD: 150.000đ)
        feeAmount: number;   // Phí cổng (VD: 3.000đ)
        netAmount: number;   // Thực nhận (VD: 147.000đ)
    }) {
        const { transactionId, grossAmount, feeAmount, netAmount } = params;
        const accounts = await this.prisma.ledgerAccount.findMany({
            where: {
                code: {
                    in: [
                        SYSTEM_ACCOUNTS.GATEWAY_CLEARING,
                        SYSTEM_ACCOUNTS.MERCHANT_REVENUE,
                        SYSTEM_ACCOUNTS.GATEWAY_FEE,
                    ]
                }
            }
        })

        const clearingAcc = accounts.find((a) => a.code === SYSTEM_ACCOUNTS.GATEWAY_CLEARING)!;
        const revenueAcc = accounts.find((a) => a.code === SYSTEM_ACCOUNTS.MERCHANT_REVENUE)!;
        const feeAcc = accounts.find((a) => a.code === SYSTEM_ACCOUNTS.GATEWAY_FEE)!;

        // Ghi 3 dòng đối ứng vào Sổ cái: Tổng DEBIT = Tổng CREDIT = 150.000đ
        await this.prisma.ledgerEntry.createMany({
            data: [
                // Dòng 1: DEBIT Cổng thanh toán (+150.000đ)
                {
                    transactionId,
                    accountId: clearingAcc.id,
                    direction: EntryType.DEBIT,
                    amount: BigInt(grossAmount),
                    description: `Nhận tiền thanh toán từ khách qua cổng`,
                },
                // Dòng 2: CREDIT Doanh thu (+147.000đ)
                {
                    transactionId,
                    accountId: revenueAcc.id,
                    direction: EntryType.CREDIT,
                    amount: BigInt(netAmount),
                    description: `Ghi nhận doanh thu đơn hàng`,
                },
                // Dòng 3: CREDIT Phí cổng (+3.000đ)
                {
                    transactionId,
                    accountId: feeAcc.id,
                    direction: EntryType.CREDIT,
                    amount: BigInt(feeAmount),
                    description: `Phí xử lý giao dịch cổng thanh toán`,
                },
            ],
        });
        this.logger.log(`📊 [Ledger] Đã ghi 3 bút toán đối ứng cân bằng cho Transaction ${transactionId}`);
    }

    // 2. Lấy số dư thực tế của tất cả các "Hũ tiền"
    async getAccountBalances() {
        const accounts = await this.prisma.ledgerAccount.findMany({
            include: {
                entries: true,
            },
        });
        return accounts.map((acc) => {
            // Tính tổng số dư bằng cách cộng/trừ các dòng entries
            const totalDebit = acc.entries
                .filter((e) => e.direction === EntryType.DEBIT)
                .reduce((sum, e) => sum + Number(e.amount), 0);
            const totalCredit = acc.entries
                .filter((e) => e.direction === EntryType.CREDIT)
                .reduce((sum, e) => sum + Number(e.amount), 0);
            // Quy tắc số dư kế toán:
            // Tài sản (ASSET): Số dư = DEBIT - CREDIT
            // Doanh thu (REVENUE) & Chi phí (EXPENSE): Số dư = CREDIT - DEBIT
            let currentBalance = 0;
            if (acc.type === AccountType.ASSET) {
                currentBalance = totalDebit - totalCredit;
            } else {
                currentBalance = totalCredit - totalDebit;
            }
            return {
                id: acc.id,
                code: acc.code,
                name: acc.name,
                type: acc.type,
                currentBalance,
                totalEntriesCount: acc.entries.length,
            };
        });
    }


    // 3. Ghi nhận bút toán đảo khi hoàn tiền (Refund Reversal)
    async recordRefundSuccess(params: {
        transactionId: string;
        refundAmount: number;
        reason: string;
    }) {
        const { transactionId, refundAmount, reason } = params;

        const accounts = await this.prisma.ledgerAccount.findMany({
            where: {
                code: {
                    in: [SYSTEM_ACCOUNTS.GATEWAY_CLEARING, SYSTEM_ACCOUNTS.MERCHANT_REVENUE],
                },
            },
        });

        const clearingAcc = accounts.find((a) => a.code === SYSTEM_ACCOUNTS.GATEWAY_CLEARING)!;
        const revenueAcc = accounts.find((a) => a.code === SYSTEM_ACCOUNTS.MERCHANT_REVENUE)!;

        // Ghi 2 dòng bút toán đảo:
        await this.prisma.ledgerEntry.createMany({
            data: [
                // Dòng 1: DEBIT Doanh thu (Giảm doanh thu của Shop)
                {
                    transactionId,
                    accountId: revenueAcc.id,
                    direction: EntryType.DEBIT,
                    amount: BigInt(refundAmount),
                    description: `Hoàn tiền cho khách: ${reason}`,
                },
                // Dòng 2: CREDIT Tiền gửi Cổng (Trừ tiền cổng thanh toán chuyển trả khách)
                {
                    transactionId,
                    accountId: clearingAcc.id,
                    direction: EntryType.CREDIT,
                    amount: BigInt(refundAmount),
                    description: `Trừ tiền cổng thanh toán để trả lại khách`,
                },
            ],
        });

        this.logger.log(`🔄 [Ledger] Đã ghi bút toán đảo hoàn tiền ${refundAmount}đ cho Transaction ${transactionId}`);
    }



}
