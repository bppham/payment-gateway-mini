import { LedgerBalance } from '@/types/payment';
import { formatVND } from '@/utils/format';
import { Wallet, TrendingUp, Receipt } from 'lucide-react';

interface BalanceCardsProps {
  balances: LedgerBalance[];
  loading: boolean;
}

export function BalanceCards({ balances, loading }: BalanceCardsProps) {
  const revenueAcc = balances.find((b) => b.code === 'ACC_MERCHANT_REVENUE');
  const clearingAcc = balances.find((b) => b.code === 'ACC_GATEWAY_CLEARING');
  const feeAcc = balances.find((b) => b.code === 'ACC_GATEWAY_FEE');

  const revenueBal = revenueAcc?.currentBalance || 0;
  const clearingBal = clearingAcc?.currentBalance || 0;
  const feeBal = feeAcc?.currentBalance || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      
      {/* Card 1: Doanh thu thực nhận */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
            Doanh thu thực nhận
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Wallet className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
            {loading ? (
              <span className="text-zinc-300 animate-pulse">...</span>
            ) : (
              formatVND(revenueBal)
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Số tiền sau khi trừ phí giao dịch
          </p>
        </div>
      </div>

      {/* Card 2: Tổng tiền thanh toán */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
            Tổng thanh toán
          </span>
          <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-700 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
            {loading ? (
              <span className="text-zinc-300 animate-pulse">...</span>
            ) : (
              formatVND(clearingBal)
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Tổng giá trị khách hàng đã chuyển
          </p>
        </div>
      </div>

      {/* Card 3: Phí giao dịch */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
            Phí giao dịch
          </span>
          <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-700 flex items-center justify-center">
            <Receipt className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
            {loading ? (
              <span className="text-zinc-300 animate-pulse">...</span>
            ) : (
              formatVND(feeBal)
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Phí dịch vụ cổng xử lý thanh toán
          </p>
        </div>
      </div>

    </div>
  );
}
