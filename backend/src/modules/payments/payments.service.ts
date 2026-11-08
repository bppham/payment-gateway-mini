import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MockPaymentProvider } from '../providers/mock.provider';
import { SepayPaymentProvider } from '../providers/sepay.provider';
import { CreatePaymentDTO } from './dto/create-payment.dto';
import { randomUUID } from 'crypto';
import { PaymentProvider, PaymentStatus } from '@prisma/client';
import { LedgerService } from '../ledger/ledger.service';
import { RefundPaymentDTO } from './dto/refund-payment.dto';

@Injectable()
export class PaymentsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly mockProvider: MockPaymentProvider,
        private readonly sepayProvider: SepayPaymentProvider,
        private readonly ledgerService: LedgerService,
    ) { }

    async createPayment(dto: CreatePaymentDTO, idempotencyKeyHeader?: string) {
        const order = await this.prisma.order.findUnique({
            where: {
                id: dto.orderId,
            }
        });

        if (!order) {
            throw new NotFoundException(`Không tìm thấy đơn hàng với ID: ${dto.orderId}`);
        }

        if (order.status === 'PAID') {
            throw new BadRequestException('Đơn hàng này đã được thanh toán thành công trước đó!');
        }

        const idempotencyKey = idempotencyKeyHeader ?? `idemp_${randomUUID()}`;

        const transaction = await this.prisma.paymentTransaction.create({
            data: {
                orderId: order.id,
                idempotencyKey,
                provider: dto.provider,
                amount: order.amount,
                currency: order.currency,
                status: PaymentStatus.INITIATED,
            }
        });

        let paymentResult;
        if (dto.provider === PaymentProvider.MOCK) {
            paymentResult = await this.mockProvider.createPaymentUrl({
                transactionId: transaction.id,
                orderId: order.id,
                orderCode: order.orderCode,
                amount: Number(order.amount),
                currency: order.currency,
                description: order.description ?? `Thanh toan don hang ${order.orderCode}`,
                returnUrl: dto.returnUrl,
            });
        } else if (dto.provider === PaymentProvider.SEPAY) {
            paymentResult = await this.sepayProvider.createPaymentUrl({
                transactionId: transaction.id,
                orderId: order.id,
                orderCode: order.orderCode,
                amount: Number(order.amount),
                currency: order.currency,
                description: order.description ?? `Thanh toan don hang ${order.orderCode}`,
                returnUrl: dto.returnUrl,
            });
        } else {
            throw new BadRequestException(`Cổng thanh toán ${dto.provider} đang được phát triển`);
        }

        await this.prisma.paymentTransaction.update({
            where: { id: transaction.id },
            data: {
                providerTransactionId: paymentResult.providerTransactionId,
            },
        });

        return {
            transactionId: transaction.id,
            orderCode: order.orderCode,
            amount: Number(order.amount),
            currency: order.currency,
            paymentUrl: paymentResult.paymentUrl,
        };
    }

    async refundPayment(transactionId: string, dto: RefundPaymentDTO) {
        // 1. Tìm giao dịch gốc
        const transaction = await this.prisma.paymentTransaction.findUnique({
            where: { id: transactionId },
            include: { refunds: true },
        });

        if (!transaction) {
            throw new NotFoundException(`Không tìm thấy giao dịch: ${transactionId}`);
        }

        // 2. Chỉ cho phép hoàn tiền nếu giao dịch đã SUCCESS hoặc PARTIAL_REFUNDED
        if (
            transaction.status !== PaymentStatus.SUCCESS &&
            transaction.status !== PaymentStatus.PARTIAL_REFUNDED
        ) {
            throw new BadRequestException(
                `Không thể hoàn tiền cho giao dịch đang ở trạng thái: ${transaction.status}`,
            );
        }

        // 3. Tính toán số tiền đã hoàn trước đó và số tiền tối đa còn có thể hoàn
        const totalPaid = Number(transaction.amount);
        const alreadyRefunded = transaction.refunds
            .filter((r) => r.status === 'SUCCESS')
            .reduce((sum, r) => sum + Number(r.amount), 0);

        const remainingRefundable = totalPaid - alreadyRefunded;

        if (remainingRefundable <= 0) {
            throw new BadRequestException('Giao dịch này đã được hoàn tiền toàn bộ 100% trước đó!');
        }

        // Nếu không truyền amount thì hoàn toàn bộ số tiền còn lại
        const refundAmount = dto.amount ?? remainingRefundable;

        if (refundAmount > remainingRefundable) {
            throw new BadRequestException(
                `Số tiền yêu cầu hoàn (${refundAmount}đ) vượt quá số tiền còn lại có thể hoàn (${remainingRefundable}đ)!`,
            );
        }

        // 4. Mở Database Transaction (ACID)
        const providerRefundId = `REFUND_${transaction.provider}_${Date.now()}`;

        // A. Lưu bảng refunds
        const refund = await this.prisma.refund.create({
            data: {
                paymentTransactionId: transaction.id,
                providerRefundId,
                amount: BigInt(refundAmount),
                reason: dto.reason,
                status: 'SUCCESS',
            },
        });

        // B. Ghi bút toán đảo vào Ledger
        await this.ledgerService.recordRefundSuccess({
            transactionId: transaction.id,
            refundAmount,
            reason: dto.reason,
        });

        // C. Cập nhật trạng thái giao dịch: Hoàn toàn phần (REFUNDED) hay Hoàn 1 phần (PARTIAL_REFUNDED)
        const newStatus =
            alreadyRefunded + refundAmount >= totalPaid
                ? PaymentStatus.REFUNDED
                : PaymentStatus.PARTIAL_REFUNDED;

        await this.prisma.paymentTransaction.update({
            where: { id: transaction.id },
            data: { status: newStatus },
        });

        return {
            refundId: refund.id,
            transactionId: transaction.id,
            refundAmount,
            remainingRefundable: remainingRefundable - refundAmount,
            status: newStatus,
            reason: dto.reason,
        };
    }

    async getTransactions() {
        const list = await this.prisma.paymentTransaction.findMany({
            orderBy: { createdAt: 'desc' },
            take: 20,
            include: { refunds: true },
        });
        return list.map((tx) => ({
            ...tx,
            amount: Number(tx.amount),
            feeAmount: Number(tx.feeAmount),
            netAmount: tx.netAmount ? Number(tx.netAmount) : null,
            refunds: tx.refunds.map((r) => ({
                ...r,
                amount: Number(r.amount),
            })),
        }));
    }
}
