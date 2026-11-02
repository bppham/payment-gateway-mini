import { PaymentTransaction, PaymentStatus } from '@/types/payment';
import { formatVND, formatDateTime, formatShortId } from '@/utils/format';
import { RotateCcw, Clock } from 'lucide-react';

interface TransactionTableProps {
  transactions: PaymentTransaction[];
  onSelectRefund: (tx: PaymentTransaction) => void;
}

export function TransactionTable({ transactions, onSelectRefund }: TransactionTableProps) {
  const getBadgeStyle = (status: PaymentStatus) => {
    switch (status) {
      case 'SUCCESS':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PARTIAL_REFUNDED':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'REFUNDED':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      case 'FAILED':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  const getStatusLabel = (status: PaymentStatus) => {
    switch (status) {
      case 'SUCCESS': return 'Thành công';
      case 'PARTIAL_REFUNDED': return 'Hoàn 1 phần';
      case 'REFUNDED': return 'Đã hoàn tất';
      case 'FAILED': return 'Thất bại';
      default: return status;
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Lịch sử giao dịch gần đây</h2>
          <p className="text-xs text-slate-500 mt-0.5">Danh sách các giao dịch thanh toán qua cổng</p>
        </div>
        <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium">
          {transactions.length} giao dịch
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th className="px-6 py-3.5">Mã GD</th>
              <th className="px-6 py-3.5">Cổng</th>
              <th className="px-6 py-3.5">Số tiền</th>
              <th className="px-6 py-3.5">Trạng thái</th>
              <th className="px-6 py-3.5">Thời gian</th>
              <th className="px-6 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-slate-400 font-medium">
                  Chưa có giao dịch nào được ghi nhận.
                </td>
              </tr>
            ) : (
              transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs text-slate-900 font-bold">
                    {formatShortId(tx.id)}
                  </td>
                  <td className="px-6 py-4 uppercase text-xs font-bold text-slate-700">
                    {tx.provider}
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-900">
                    {formatVND(tx.amount)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${getBadgeStyle(tx.status)}`}>
                      {getStatusLabel(tx.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {formatDateTime(tx.createdAt)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {tx.status === 'SUCCESS' || tx.status === 'PARTIAL_REFUNDED' ? (
                      <button
                        onClick={() => onSelectRefund(tx)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg transition-colors active:scale-95 shadow-sm"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Hoàn tiền
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 italic font-normal">Không khả dụng</span>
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
