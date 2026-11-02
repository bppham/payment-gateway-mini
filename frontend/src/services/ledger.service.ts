import { apiRequest } from '@/utils/api';
import { LedgerBalance } from '@/types/payment';

export const ledgerService = {
    getBalances: () => apiRequest<LedgerBalance[]>('/ledger/balances'),
};
