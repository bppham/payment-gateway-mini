import { PaymentProvider } from '@prisma/client';

export interface CreatePaymentUrlInput {
    transactionId: string;
    orderId?: string;
    orderCode: string;
    amount: number;
    currency: string;
    description: string;
    returnUrl?: string;
}

export interface PaymentUrlResult {
    paymentUrl: string;
    providerTransactionId?: string;
}

export interface IPaymentProvider {
    readonly providerName: PaymentProvider;
    createPaymentUrl(input: CreatePaymentUrlInput): Promise<PaymentUrlResult>;
    verifyWebhookSignature(payload: any, signature: string): boolean;
}
