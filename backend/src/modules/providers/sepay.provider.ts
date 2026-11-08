import { Injectable, Logger } from '@nestjs/common';
import { PaymentProvider } from '@prisma/client';
import {
    IPaymentProvider,
    CreatePaymentUrlInput,
    PaymentUrlResult,
} from './payment-provider.interface';

@Injectable()
export class SepayPaymentProvider implements IPaymentProvider {
    private readonly logger = new Logger(SepayPaymentProvider.name);
    readonly providerName = PaymentProvider.SEPAY;

    async createPaymentUrl(input: CreatePaymentUrlInput): Promise<PaymentUrlResult> {
        const bankAccount = process.env.SEPAY_BANK_ACCOUNT || '0000000001';
        const bankName = process.env.SEPAY_BANK_NAME || 'Vietcombank';

        // Format nội dung chuyển khoản: loại bỏ ký tự đặc biệt, chuẩn hóa chữ in hoa
        // Ví dụ: ORDER-1794023362917-FLSNK -> ORDER1794023362917FLSNK
        const transferContent = input.orderCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

        // Chuỗi ảnh VietQR chuẩn Napas 247 của SePay
        const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(bankAccount)}&bank=${encodeURIComponent(bankName)}&amount=${input.amount}&des=${encodeURIComponent(transferContent)}`;

        const frontendUrl = process.env.APP_URL || 'http://localhost:3001';
        const paymentUrl = `${frontendUrl}/checkout/sepay?orderId=${input.orderId || ''}&txId=${input.transactionId}&orderCode=${encodeURIComponent(input.orderCode)}&amount=${input.amount}&content=${encodeURIComponent(transferContent)}&qr=${encodeURIComponent(qrUrl)}`;

        this.logger.log(`✅ [SePay Provider] Sinh mã VietQR cho Order ${input.orderCode} (${input.amount} VND) -> ${qrUrl}`);

        return {
            paymentUrl,
            providerTransactionId: `SEPAY_PENDING_${Date.now()}`,
        };
    }

    verifyWebhookSignature(payload: any, signature?: string): boolean {
        const apiKey = process.env.SEPAY_API_KEY;
        if (!apiKey) return true;

        if (!signature) return false;
        const cleanSignature = signature.replace(/^(Apikey|Bearer)\s+/i, '').trim();
        return cleanSignature === apiKey.trim();
    }
}
