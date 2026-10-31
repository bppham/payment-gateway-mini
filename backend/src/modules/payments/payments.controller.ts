import { Body, Controller, Headers, Post, UseInterceptors } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDTO } from './dto/create-payment.dto';
import { IdempotencyInterceptor } from '../../common/interceptors/idempotency.interceptor';
import { Idempotent } from '../../common/decorators/idempotent.decorator';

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
}
