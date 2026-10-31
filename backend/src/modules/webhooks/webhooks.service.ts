import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { OrderStatus, PaymentProvider, PaymentStatus, WebhookStatus } from '@prisma/client';
import { LedgerService } from '../ledger/ledger.service';

@Injectable()
export class WebhooksService {
    private readonly logger = new Logger(WebhooksService.name);

    constructor(private readonly prisma: PrismaService, private readonly ledgerService: LedgerService) { }

    async logWebhookEvent(provider: PaymentProvider, payload: any, signature?: string) {
        return this.prisma.webhookEvent.create({
            data: {
                provider,
                providerEventId: payload.providerTransactionId ?? `mock_evt_${Date.now()}`,
                eventType: payload.status ?? 'payment.succeeded',
                payload: payload,
                signature: signature,
                status: WebhookStatus.RECEIVED,
            }
        })
    }

    async processPaymentSuccess(payload: {
        transactionId: string,
        providerTransactionId?: string,
        amount?: number
    }) {
        this.logger.log(`🔄 [Worker] Bắt đầu xử lý đơn cho Transaction: ${payload.transactionId}`);

        // Tìm giao dịch trong DB
        const transaction = await this.prisma.paymentTransaction.findUnique({
            where: { id: payload.transactionId },
        });

        if (!transaction) {
            this.logger.error(`❌ Không tìm thấy giao dịch: ${payload.transactionId}`);
            return;
        }

        if (transaction.status === PaymentStatus.SUCCESS) {
            this.logger.warn(`⚠️ Giao dịch ${payload.transactionId} đã SUCCESS trước đó, bỏ qua!`);
            return;
        }

        // Mở Database Transaction (ACID): Cập nhật Transaction VÀ Order cùng lúc
        await this.prisma.$transaction([
            this.prisma.paymentTransaction.update({
                where: { id: transaction.id },
                data: {
                    status: PaymentStatus.SUCCESS,
                    paidAt: new Date(),
                    providerTransactionId: payload.providerTransactionId ?? transaction.providerTransactionId,
                },
            }),
            this.prisma.order.update({
                where: { id: transaction.orderId },
                data: {
                    status: OrderStatus.PAID,
                }
            })
        ])
        this.logger.log(`✅ [Worker] Đã cập nhật Order ${transaction.orderId} thành PAID!`);

        const grossAmount = Number(transaction.amount); // Ví dụ: 150.000đ
        const feeAmount = Math.round(grossAmount * 0.02); // Giả sử phí cổng là 2% (3.000đ)
        const netAmount = grossAmount - feeAmount;

        await this.ledgerService.recordPaymentSuccess({
            transactionId: transaction.id,
            grossAmount,
            feeAmount,
            netAmount,
        });

    }

}
