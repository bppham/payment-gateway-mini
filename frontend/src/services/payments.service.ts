import { apiRequest } from '@/utils/api';
import { PaymentTransaction } from '@/types/payment';

export interface RefundRequest {
    amount?: number;
    reason?: string;
}

export interface CreatePaymentRequest {
    orderId: string;
    provider: string; // 'MOCK'
    returnUrl?: string;
}

export const paymentsService = {
    getTransactions: () => apiRequest<PaymentTransaction[]>('/payments'),

    refund: (id: string, data: RefundRequest) =>
        apiRequest(`/payments/${id}/refund`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    createPayment: (data: CreatePaymentRequest, idempotencyKey: string) =>
        apiRequest<{ paymentUrl: string; transactionId: string }>('/payments', {
            method: 'POST',
            headers: {
                'idempotency-key': idempotencyKey,
            },
            body: JSON.stringify(data),
        }),
};
