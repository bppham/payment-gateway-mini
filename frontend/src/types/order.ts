export interface Order {
    id: string;
    orderCode: string;
    userId: string;
    amount: number;
    currency: string;
    status: 'PENDING' | 'PAID' | 'CANCELLED';
    description?: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateOrderDTO {
    userId: string;
    amount: number;
    currency?: string;
    description?: string;
}