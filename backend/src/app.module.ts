import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { PrismaModule } from './database/prisma.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RedisModule } from './common/redis/redis.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';
import { LedgerModule } from './modules/ledger/ledger.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    OrdersModule,
    PaymentsModule,
    PrismaModule,
    RedisModule,
    WebhooksModule,
    LedgerModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule { }
