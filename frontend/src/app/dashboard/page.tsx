'use client';

import { useEffect, useState } from 'react';
import { ledgerService } from '@/services/ledger.service';
import { paymentsService } from '@/services/payments.service';
import { LedgerBalance, PaymentTransaction } from '@/types/payment';
import { BalanceCards } from '@/components/dashboard/BalanceCards';
import { TransactionTable } from '@/components/dashboard/TransactionTable';
import { RefundModal } from '@/components/dashboard/RefundModal';
import { CreateOrderModal } from '@/components/dashboard/CreateOrderModal';
import { RefreshCw, ShoppingCart } from 'lucide-react';

export default function DashboardPage() {
  const [balances, setBalances] = useState<LedgerBalance[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal tạo đơn hàng mới
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);

  // Transaction được chọn để hoàn tiền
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
    <div className="min-h-screen bg-slate-50/70 p-6 md:p-10 font-sans text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Dashboard */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Merchant Dashboard
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Theo dõi dòng tiền Sổ cái (Double-Entry) và Quản lý giao dịch thanh toán / Hoàn tiền.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Nút Mở Popup Tạo đơn hàng mới */}
            <button
              onClick={() => setIsCreateOrderOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Tạo đơn hàng mới</span>
            </button>

            {/* Nút Làm mới số dư */}
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-100 transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Làm mới dữ liệu
            </button>
          </div>
        </div>

        {/* Thông báo lỗi nếu có */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium">
            ⚠️ <strong>Lỗi:</strong> {error}
          </div>
        )}

        {/* 1. Phần Thẻ KPI Số Dư Sổ Cái */}
        <BalanceCards balances={balances} loading={loading} />

        {/* 2. Phần Bảng Lịch Sử Giao Dịch */}
        <TransactionTable
          transactions={transactions}
          onSelectRefund={(tx) => setSelectedTx(tx)}
        />

      </div>

      {/* Popup Tạo đơn hàng mới */}
      {isCreateOrderOpen && (
        <CreateOrderModal onClose={() => setIsCreateOrderOpen(false)} />
      )}

      {/* Popup Hoàn Tiền */}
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
