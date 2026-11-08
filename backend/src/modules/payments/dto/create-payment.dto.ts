import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { PaymentProvider } from '@prisma/client';

export class CreatePaymentDTO {
    @IsUUID('4', { message: 'orderId phải là định dạng UUID' })
    @IsNotEmpty({ message: 'orderId không được để trống' })
    orderId: string;

    @IsEnum(PaymentProvider, {
        message: 'provider phải là một trong các giá trị: MOCK, SEPAY, VNPAY, MOMO, STRIPE, ZALOPAY',
    })
    @IsNotEmpty()
    provider: PaymentProvider;

    @IsString()
    @IsOptional()
    returnUrl?: string;
}
