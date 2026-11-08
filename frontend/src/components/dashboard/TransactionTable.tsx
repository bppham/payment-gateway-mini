'use client';

import { useState } from 'react';
import { PaymentTransaction, PaymentStatus } from '@/types/payment';
import { formatVND, formatDateTime, formatShortId } from '@/utils/format';
import { RotateCcw, Clock, Plus, Check, Copy } from 'lucide-react';

interface TransactionTableProps {
  transactions: PaymentTransaction[];
  onSelectRefund: (tx: PaymentTransaction) => void;
  onOpenCreateOrder: () => void;
}

export function TransactionTable({
  transactions,
  onSelectRefund,
  onOpenCreateOrder,
}: TransactionTableProps) {
  const [filter, setFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (filter === 'ALL') return true;
    return tx.status === filter;
  });

  const getStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'SUCCESS':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
      case 'INITIATED':
      case 'PENDING':
        return 'bg-amber-50 text-amber-700 border-amber-200/80';
      case 'PARTIAL_REFUNDED':
        return 'bg-blue-50 text-blue-700 border-blue-200/80';
      case 'REFUNDED':
        return 'bg-zinc-100 text-zinc-600 border-zinc-200';
      case 'FAILED':
        return 'bg-red-50 text-red-700 border-red-200/80';
      default:
        return 'bg-zinc-100 text-zinc-700 border-zinc-200';
    }
  };

  const getStatusLabel = (status: PaymentStatus) => {
    switch (status) {
      case 'SUCCESS':
        return 'Thành công';
      case 'INITIATED':
      case 'PENDING':
        return 'Đang chờ';
      case 'PARTIAL_REFUNDED':
        return 'Hoàn một phần';
      case 'REFUNDED':
        return 'Đã hoàn tiền';
      case 'FAILED':
        return 'Thất bại';
      default:
        return status;
    }
  };

  return (
    <div className="bg-white border border-zinc-200/80 rounded-2xl shadow-xs overflow-hidden">
      
      {/* Table Header & Filters */}
      <div className="p-4 sm:p-5 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-zinc-900">Lịch sử giao dịch</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Tổng cộng {transactions.length} giao dịch gần nhất
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-zinc-100/80 p-1 rounded-xl text-xs font-medium self-start sm:self-auto">
          <button
            onClick={() => setFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
              filter === 'ALL'
                ? 'bg-white text-zinc-900 shadow-2xs font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Tất cả
          </button>
          <button
            onClick={() => setFilter('SUCCESS')}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
              filter === 'SUCCESS'
                ? 'bg-white text-emerald-700 shadow-2xs font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Thành công
          </button>
          <button
            onClick={() => setFilter('REFUNDED')}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
              filter === 'REFUNDED'
                ? 'bg-white text-zinc-900 shadow-2xs font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Đã hoàn tiền
          </button>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50/75 border-b border-zinc-100 text-zinc-500 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-5 py-3">Mã GD</th>
              <th className="px-5 py-3">Phương thức</th>
              <th className="px-5 py-3">Số tiền</th>
              <th className="px-5 py-3">Trạng thái</th>
              <th className="px-5 py-3">Thời gian</th>
              <th className="px-5 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-700 font-medium">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-zinc-400">
                  <p className="text-sm text-zinc-600 font-semibold mb-1">Chưa có giao dịch nào</p>
                  <p className="text-xs text-zinc-400 mb-4">Tạo đơn hàng mới để bắt đầu nhận thanh toán</p>
                  <button
                    onClick={onOpenCreateOrder}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tạo đơn hàng</span>
                  </button>
                </td>
              </tr>
            ) : (
              filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-zinc-50/60 transition-colors">
                  
                  {/* Mã GD */}
                  <td className="px-5 py-3.5 font-mono">
                    <div className="flex items-center gap-1.5 text-zinc-900 font-semibold">
                      <span>{formatShortId(tx.id)}</span>
                      <button
                        onClick={() => copyToClipboard(tx.id)}
                        className="text-zinc-400 hover:text-zinc-600 p-0.5 rounded cursor-pointer"
                        title="Sao chép UUID"
                      >
                        {copiedId === tx.id ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </td>

                  {/* Cổng */}
                  <td className="px-5 py-3.5">
                    <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-zinc-100 text-zinc-700 border border-zinc-200">
                      {tx.provider === 'SEPAY' ? 'VietQR SePay' : 'Mock Gateway'}
                    </span>
                  </td>

                  {/* Số tiền */}
                  <td className="px-5 py-3.5 font-bold text-zinc-900">
                    {formatVND(tx.amount)}
                  </td>

                  {/* Trạng thái */}
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadge(tx.status)}`}>
                      {getStatusLabel(tx.status)}
                    </span>
                  </td>

                  {/* Thời gian */}
                  <td className="px-5 py-3.5 text-zinc-500">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-zinc-400" />
                      <span>{formatDateTime(tx.createdAt)}</span>
                    </div>
                  </td>

                  {/* Nút Hoàn tiền */}
                  <td className="px-5 py-3.5 text-right">
                    {tx.status === 'SUCCESS' || tx.status === 'PARTIAL_REFUNDED' ? (
                      <button
                        onClick={() => onSelectRefund(tx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Hoàn tiền
                      </button>
                    ) : (
                      <span className="text-zinc-400 text-xs">—</span>
                    )}
                  </td>

                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
