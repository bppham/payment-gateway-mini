import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { MockPaymentProvider } from '../providers/mock.provider';
import { SepayPaymentProvider } from '../providers/sepay.provider';
import { LedgerModule } from '../ledger/ledger.module';

@Module({
  imports: [LedgerModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, MockPaymentProvider, SepayPaymentProvider],
  exports: [PaymentsService, SepayPaymentProvider],
})
export class PaymentsModule { }
