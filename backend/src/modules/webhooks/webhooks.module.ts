import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';
import { LedgerModule } from '../ledger/ledger.module';

@Module({
  imports: [
    LedgerModule,
    ClientsModule.register([
      {
        name: 'RABBITMQ_PAYMENT_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: [process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672'],
          queue: 'payment_webhook_queue',
          queueOptions: {
            durable: true,
          },
        },
      },
    ]),
  ],
  controllers: [WebhooksController],
  providers: [WebhooksService],
})
export class WebhooksModule { }
