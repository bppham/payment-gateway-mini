import { apiRequest } from '@/utils/api';
import { Order, CreateOrderDTO } from '@/types/order';

export const ordersService = {
    getOrderById: (id: string) => apiRequest<Order>(`/orders/${id}`),
    createOrder: (dto: CreateOrderDTO) =>
        apiRequest<Order>('/orders', {
            method: 'POST',
            body: JSON.stringify(dto),
        }),
};