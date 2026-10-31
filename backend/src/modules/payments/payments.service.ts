import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MockPaymentProvider } from '../providers/mock.provider';
import { CreatePaymentDTO } from './dto/create-payment.dto';
import { randomUUID } from 'crypto';
import { PaymentProvider, PaymentStatus } from '@prisma/client';

@Injectable()
export class PaymentsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly mockProvider: MockPaymentProvider,
    ) { }

    async createPayment(dto: CreatePaymentDTO, idempotencyKeyHeader?: string) {
        const order = await this.prisma.order.findUnique({
            where: {
                id: dto.orderId,
            }
        })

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
        })

        let paymentResult;
        if (dto.provider === PaymentProvider.MOCK) {
            paymentResult = await this.mockProvider.createPaymentUrl({
                transactionId: transaction.id,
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
}
