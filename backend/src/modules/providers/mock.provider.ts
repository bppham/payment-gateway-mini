import { Injectable } from '@nestjs/common';
import { PaymentProvider } from '@prisma/client';
import {
    IPaymentProvider,
    CreatePaymentUrlInput,
    PaymentUrlResult,
} from './payment-provider.interface';

@Injectable()
export class MockPaymentProvider implements IPaymentProvider {
    readonly providerName = PaymentProvider.MOCK;

    async createPaymentUrl(input: CreatePaymentUrlInput): Promise<PaymentUrlResult> {
        // Giả lập sinh ra 1 đường link trang thanh toán giả định của cổng
        const fakeToken = Buffer.from(
            JSON.stringify({
                txId: input.transactionId,
                amount: input.amount,
                orderCode: input.orderCode,
            }),
        ).toString('base64');

        const paymentUrl = `http://localhost:3000/api/v1/mock-payment/checkout?token=${fakeToken}`;

        return {
            paymentUrl,
            providerTransactionId: `MOCK_TRANS_${Date.now()}`,
        };
    }

    verifyWebhookSignature(payload: any, signature: string): boolean {
        return true; // Mock luôn hợp lệ
    }
}
