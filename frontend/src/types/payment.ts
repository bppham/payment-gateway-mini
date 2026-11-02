// 1. Chuẩn response của Backend (từ TransformInterceptor)
export interface ApiResponse<T> {
    success: boolean;
    statusCode: number;
    data: T;
    timestamp: string;
}

// 2. Trạng thái thanh toán
export type PaymentStatus =
    | 'INITIATED'
    | 'PENDING'
    | 'SUCCESS'
    | 'FAILED'
    | 'PARTIAL_REFUNDED'
    | 'REFUNDED';

export interface LedgerBalance {
    id: string;
    code: string;
    name: string;
    type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
    currentBalance: number;
    totalEntriesCount: number;
}

export interface RefundItem {
    id: string;
    amount: number;
    reason?: string;
    status: string;
    createdAt: string;
}


export interface PaymentTransaction {
    id: string;
    orderId: string;
    provider: string;
    amount: number;
    currency: string;
    status: PaymentStatus;
    createdAt: string;
    updatedAt: string;
    refunds?: RefundItem[]
}