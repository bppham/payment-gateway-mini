import { apiRequest } from '@/utils/api';
import { PaymentTransaction } from '@/types/payment';

export interface RefundRequest {
    amount?: number;
    reason?: string;
}

export const paymentsService = {
    getTransactions: () => apiRequest<PaymentTransaction[]>('/payments'),

    refund: (id: string, data: RefundRequest) =>
        apiRequest(`/payments/${id}/refund`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),
};
