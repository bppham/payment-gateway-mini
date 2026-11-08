import { Body, Controller, Headers, Inject, Param, Post } from '@nestjs/common';
import { ClientProxy, Ctx, EventPattern, Payload } from '@nestjs/microservices';
import { WebhooksService } from './webhooks.service';
import { PaymentProvider } from '@prisma/client';

@Controller('webhooks')
export class WebhooksController {
    constructor(
        private readonly webhooksService: WebhooksService,
        @Inject('RABBITMQ_PAYMENT_SERVICE') private readonly rabbitClient: ClientProxy,
    ) { }

    // -------------------------------------------------------------
    // 1. ENDPOINT HTTP: Hứng Webhook từ các cổng (Mock, SePay, ...)
    // -------------------------------------------------------------
    @Post(':provider')
    async handleWebhook(
        @Param('provider') providerStr: string,
        @Body() payload: any,
        @Headers('x-signature') signature?: string,
        @Headers('authorization') authorization?: string,
    ) {
        const provider = providerStr.toUpperCase() as PaymentProvider;
        const authHeader = authorization || signature;

        // A. Lưu log vào DB trước để làm bằng chứng (Audit)
        const event = await this.webhooksService.logWebhookEvent(provider, payload, authHeader);

        // B. Bắn message vào RabbitMQ (Non-blocking async)
        this.rabbitClient.emit('payment.webhook.received', {
            eventId: event.id,
            provider,
            payload,
            signature: authHeader,
        });

        // C. Trả lời ngay 200 OK cho cổng thanh toán
        return {
            success: true,
            received: true,
            message: 'Webhook received and queued for processing',
        };
    }

    // -------------------------------------------------------------
    // 2. RABBITMQ WORKER: Lắng nghe tin nhắn từ Queue và cập nhật DB
    // -------------------------------------------------------------
    @EventPattern('payment.webhook.received')
    async consumeWebhookEvent(@Payload() data: any, @Ctx() context: any) {
        const channel = context.getChannelRef();
        const originalMsg = context.getMessage();

        try {
            await this.webhooksService.processPaymentSuccess(data.payload, data.provider);
            channel.ack(originalMsg);
        } catch (error) {
            console.error('❌ Lỗi xử lý message từ Queue:', error);
            channel.nack(originalMsg, false, false);
        }
    }
}
