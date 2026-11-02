import { Body, Controller, Get, Headers, Param, Post, UseInterceptors } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDTO } from './dto/create-payment.dto';
import { IdempotencyInterceptor } from '../../common/interceptors/idempotency.interceptor';
import { Idempotent } from '../../common/decorators/idempotent.decorator';
import { RefundPaymentDTO } from './dto/refund-payment.dto';

@Controller('payments')
export class PaymentsController {
    constructor(private readonly paymentsService: PaymentsService) { }

    @Post()
    @UseInterceptors(IdempotencyInterceptor)
    @Idempotent({ ttl: 86400 })
    async createPayment(
        @Body() dto: CreatePaymentDTO,
        @Headers('idempotency-key') idempotencyKey?: string,
    ) {

        return this.paymentsService.createPayment(dto, idempotencyKey);
    }

    @Post(':id/refund')
    async refundPayment(
        @Param('id') transactionId: string,
        @Body() dto: RefundPaymentDTO,
    ) {
        return this.paymentsService.refundPayment(transactionId, dto);
    }

    @Get()
    async getTransactions() {
        return this.paymentsService.getTransactions();
    }
}
