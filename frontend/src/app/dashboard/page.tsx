'use client';

import { useEffect, useState } from 'react';
import { ledgerService } from '@/services/ledger.service';
import { paymentsService } from '@/services/payments.service';
import { LedgerBalance, PaymentTransaction } from '@/types/payment';
import { BalanceCards } from '@/components/dashboard/BalanceCards';
import { TransactionTable } from '@/components/dashboard/TransactionTable';
import { RefundModal } from '@/components/dashboard/RefundModal';
import { CreateOrderModal } from '@/components/dashboard/CreateOrderModal';
import { RefreshCw, Plus } from 'lucide-react';

export default function DashboardPage() {
  const [balances, setBalances] = useState<LedgerBalance[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<PaymentTransaction | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [balancesData, txsData] = await Promise.all([
        ledgerService.getBalances(),
        paymentsService.getTransactions(),
      ]);
      setBalances(balancesData);
      setTransactions(txsData);
    } catch (err: any) {
      setError(err.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="p-4 sm:p-6 md:p-8 font-sans text-zinc-900">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
              Tổng quan thanh toán
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
              Theo dõi số dư, doanh thu và lịch sử đơn hàng
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-zinc-200 text-zinc-700 text-xs sm:text-sm font-medium rounded-xl hover:bg-zinc-50 transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>

            <button
              onClick={() => setIsCreateOrderOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo đơn hàng</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
            {error}
          </div>
        )}

        {/* 1. Thẻ số dư */}
        <BalanceCards balances={balances} loading={loading} />

        {/* 2. Bảng giao dịch */}
        <TransactionTable
          transactions={transactions}
          onSelectRefund={(tx) => setSelectedTx(tx)}
          onOpenCreateOrder={() => setIsCreateOrderOpen(true)}
        />

      </div>

      {isCreateOrderOpen && (
        <CreateOrderModal onClose={() => setIsCreateOrderOpen(false)} />
      )}

      {selectedTx && (
        <RefundModal
          transaction={selectedTx}
          onClose={() => setSelectedTx(null)}
          onSuccess={loadData}
        />
      )}
    </div>
  );
}
