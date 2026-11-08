import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { OrderStatus, PaymentProvider, PaymentStatus, WebhookStatus } from '@prisma/client';
import { LedgerService } from '../ledger/ledger.service';

@Injectable()
export class WebhooksService {
    private readonly logger = new Logger(WebhooksService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly ledgerService: LedgerService,
    ) { }

    async logWebhookEvent(provider: PaymentProvider, payload: any, signature?: string) {
        const providerEventId = payload.id
            ? `sepay_${payload.id}`
            : (payload.providerTransactionId ?? `evt_${Date.now()}_${Math.random().toString(36).substring(7)}`);

        return this.prisma.webhookEvent.upsert({
            where: {
                provider_providerEventId: {
                    provider,
                    providerEventId,
                },
            },
            update: {
                payload,
                signature,
            },
            create: {
                provider,
                providerEventId,
                eventType: payload.transferType ? `transfer.${payload.transferType}` : (payload.status ?? 'payment.succeeded'),
                payload,
                signature,
                status: WebhookStatus.RECEIVED,
            },
        });
    }

    async processPaymentSuccess(payload: any, provider?: PaymentProvider) {
        this.logger.log(`🔄 [Worker] Bắt đầu xử lý Webhook: ${JSON.stringify(payload)}`);

        // TRƯỜNG HỢP 1: Webhook chứa trực tiếp transactionId (Mock Gateway hoặc Webhook chuyển tiếp)
        if (payload.transactionId) {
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
                    },
                }),
            ]);

            this.logger.log(`✅ [Worker] Đã cập nhật Order ${transaction.orderId} thành PAID!`);

            const grossAmount = Number(transaction.amount);
            const feeAmount = Math.round(grossAmount * 0.02); // Mock 2% phí
            const netAmount = grossAmount - feeAmount;

            await this.ledgerService.recordPaymentSuccess({
                transactionId: transaction.id,
                grossAmount,
                feeAmount,
                netAmount,
            });
            return;
        }

        // TRƯỜNG HỢP 2: Webhook từ SePay (Napas 247 VietQR)
        // SePay gửi payload: { id, gateway, accountNumber, content, transferType, transferAmount, referenceCode, ... }
        if (payload.content || payload.transferAmount) {
            if (payload.transferType && payload.transferType.toLowerCase() !== 'in') {
                this.logger.warn(`⚠️ Bỏ qua giao dịch SePay vì không phải tiền vào (transferType: ${payload.transferType})`);
                return;
            }

            const rawContent = (payload.content || '').toUpperCase();
            const cleanContent = rawContent.replace(/[^A-Z0-9]/g, '');
            const transferAmount = Number(payload.transferAmount || 0);

            this.logger.log(`🔎 [SePay Matching] Nội dung CK: "${rawContent}" (clean: "${cleanContent}"), Số tiền: ${transferAmount}đ`);

            // Lấy tất cả đơn hàng PENDING để đối soát
            const pendingOrders = await this.prisma.order.findMany({
                where: { status: OrderStatus.PENDING },
                include: {
                    payments: {
                        orderBy: { createdAt: 'desc' },
                        take: 1,
                    },
                },
            });

            // Tìm đơn hàng mà cleanCode nằm trong nội dung chuyển khoản
            const matchedOrder = pendingOrders.find((order) => {
                const cleanCode = order.orderCode.replace(/[^A-Z0-9]/g, '').toUpperCase();
                return cleanContent.includes(cleanCode);
            });

            if (!matchedOrder) {
                this.logger.warn(`⚠️ Không tìm thấy đơn hàng PENDING nào khớp với nội dung chuyển khoản: "${payload.content}"`);
                return;
            }

            // Kiểm tra số tiền nhận được
            if (transferAmount < Number(matchedOrder.amount)) {
                this.logger.error(
                    `❌ Số tiền chuyển (${transferAmount}đ) nhỏ hơn tổng tiền đơn hàng ${matchedOrder.orderCode} (${matchedOrder.amount}đ)!`,
                );
                return;
            }

            // Lấy transaction mới nhất hoặc tạo mới nếu chưa có
            let transaction = matchedOrder.payments[0];
            if (!transaction || transaction.status === PaymentStatus.SUCCESS) {
                transaction = await this.prisma.paymentTransaction.create({
                    data: {
                        orderId: matchedOrder.id,
                        idempotencyKey: `sepay_${payload.id || Date.now()}`,
                        provider: PaymentProvider.SEPAY,
                        amount: matchedOrder.amount,
                        currency: matchedOrder.currency,
                        status: PaymentStatus.INITIATED,
                    },
                });
            }

            const providerTxId = String(payload.id || payload.referenceCode || `SEPAY_${Date.now()}`);

            // Mở Database Transaction (ACID)
            await this.prisma.$transaction([
                this.prisma.paymentTransaction.update({
                    where: { id: transaction.id },
                    data: {
                        status: PaymentStatus.SUCCESS,
                        paidAt: new Date(),
                        providerTransactionId: providerTxId,
                        provider: PaymentProvider.SEPAY,
                    },
                }),
                this.prisma.order.update({
                    where: { id: matchedOrder.id },
                    data: { status: OrderStatus.PAID },
                }),
            ]);

            this.logger.log(`✅ [Worker] SePay: Khớp thành công đơn ${matchedOrder.orderCode} -> PAID!`);

            const grossAmount = Number(matchedOrder.amount);
            const feeAmount = Math.round(grossAmount * 0.01); // SePay 1% phí
            const netAmount = grossAmount - feeAmount;

            await this.ledgerService.recordPaymentSuccess({
                transactionId: transaction.id,
                grossAmount,
                feeAmount,
                netAmount,
            });
        }
    }
}
