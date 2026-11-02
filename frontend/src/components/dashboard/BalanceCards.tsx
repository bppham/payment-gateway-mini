import { LedgerBalance } from '@/types/payment';
import { formatVND } from '@/utils/format';
import { TrendingUp, Wallet, Receipt, ArrowUpRight } from 'lucide-react';

interface BalanceCardsProps {
  balances: LedgerBalance[];
  loading: boolean;
}

export function BalanceCards({ balances, loading }: BalanceCardsProps) {
  const revenueAcc = balances.find((b) => b.code === 'ACC_MERCHANT_REVENUE');
  const clearingAcc = balances.find((b) => b.code === 'ACC_GATEWAY_CLEARING');
  const feeAcc = balances.find((b) => b.code === 'ACC_GATEWAY_FEE');

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Card 1: Doanh thu */}
      <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-500">Doanh thu thực tế (Revenue)</span>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-4">
          <div className="text-2xl font-bold text-slate-900 tracking-tight">
            {loading ? 'Đang tải...' : formatVND(revenueAcc?.currentBalance)}
          </div>
          <p className="text-xs text-emerald-600 flex items-center gap-1 mt-1.5 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" /> ACC_MERCHANT_REVENUE
          </p>
        </div>
      </div>

      {/* Card 2: Tiền tạm giữ ở Gateway */}
      <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-500">Tiền tạm giữ (Clearing Asset)</span>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-4">
          <div className="text-2xl font-bold text-slate-900 tracking-tight">
            {loading ? 'Đang tải...' : formatVND(clearingAcc?.currentBalance)}
          </div>
          <p className="text-xs text-blue-600 flex items-center gap-1 mt-1.5 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" /> ACC_GATEWAY_CLEARING
          </p>
        </div>
      </div>

      {/* Card 3: Phí gateway */}
      <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-500">Phí cổng thanh toán (Expense)</span>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-4">
          <div className="text-2xl font-bold text-slate-900 tracking-tight">
            {loading ? 'Đang tải...' : formatVND(feeAcc?.currentBalance)}
          </div>
          <p className="text-xs text-amber-600 flex items-center gap-1 mt-1.5 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" /> ACC_GATEWAY_FEE
          </p>
        </div>
      </div>
    </div>
  );
}
