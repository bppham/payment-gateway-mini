import { Body, Controller, Headers, Inject, Param, Post } from '@nestjs/common';
import { ClientProxy, Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { WebhooksService } from './webhooks.service';
import { PaymentProvider } from '@prisma/client';

@Controller('webhooks')
export class WebhooksController {
    constructor(
        private readonly webhooksService: WebhooksService,
        @Inject('RABBITMQ_PAYMENT_SERVICE') private readonly rabbitClient: ClientProxy,
    ) { }

    // -------------------------------------------------------------
    // 1. ENDPOINT HTTP: Hứng Webhook từ cổng thanh toán gửi sang
    // -------------------------------------------------------------
    @Post(':provider')
    async handleWebhook(
        @Param('provider') providerStr: string,
        @Body() payload: any,
        @Headers('x-signature') signature?: string,
    ) {
        const provider = providerStr.toUpperCase() as PaymentProvider;

        // A. Lưu log vào DB trước để làm bằng chứng (Audit)
        const event = await this.webhooksService.logWebhookEvent(provider, payload, signature);

        // B. Bắn message vào RabbitMQ (mất đúng 2ms)
        this.rabbitClient.emit('payment.webhook.received', {
            eventId: event.id,
            provider,
            payload,
        });

        // C. Trả lời ngay 200 OK cho cổng thanh toán
        return {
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
            // Gọi service cập nhật đơn hàng thành PAID
            await this.webhooksService.processPaymentSuccess(data.payload);

            // Gửi tín hiệu ACK (Xác nhận hoàn thành để RabbitMQ xóa message)
            channel.ack(originalMsg);
        } catch (error) {
            console.error('❌ Lỗi xử lý message từ Queue:', error);
            // Nack và không đưa lại vào queue (hoặc để RabbitMQ đưa sang DLQ)
            channel.nack(originalMsg, false, false);
        }
    }
}
