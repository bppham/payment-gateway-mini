import { Controller, Get } from '@nestjs/common';
import { LedgerService } from './ledger.service';

@Controller('ledger')
export class LedgerController {
    constructor(private readonly ledgerService: LedgerService) { }

    // API xem số dư tất cả các hũ tiền: GET /api/v1/ledger/balances
    @Get('balances')
    async getBalances() {
        return this.ledgerService.getAccountBalances();
    }
}
