import { IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class RefundPaymentDTO {
    @IsNumber()
    @IsPositive({ message: 'Số tiền hoàn phải lớn hơn 0' })
    @IsOptional()
    amount?: number; // Nếu không truyền thì mặc định hoàn toàn bộ số tiền còn lại

    @IsString()
    @IsNotEmpty({ message: 'Vui lòng cung cấp lý do hoàn tiền' })
    reason: string;
}
