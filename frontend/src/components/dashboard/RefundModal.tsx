'use client';

import { useState } from 'react';
import { paymentsService } from '@/services/payments.service';
import { PaymentTransaction } from '@/types/payment';
import { formatVND, formatShortId } from '@/utils/format';
import { X, Loader2 } from 'lucide-react';

interface RefundModalProps {
  transaction: PaymentTransaction;
  onClose: () => void;
  onSuccess: () => void;
}

export function RefundModal({ transaction, onClose, onSuccess }: RefundModalProps) {
  const totalPaid = Number(transaction.amount);
  const totalRefunded = (transaction.refunds || [])
    .filter((r) => r.status === 'SUCCESS')
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const remainingAmount = totalPaid - totalRefunded;

  const [amount, setAmount] = useState<number>(remainingAmount);
  const [reason, setReason] = useState<string>('Khách hàng yêu cầu hoàn tiền');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setErrorMsg('Số tiền hoàn phải lớn hơn 0');
      return;
    }
    if (amount > remainingAmount) {
      setErrorMsg(`Số tiền hoàn không được vượt quá ${formatVND(remainingAmount)}`);
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg(null);
      await paymentsService.refund(transaction.id, {
        amount,
        reason: reason.trim() || 'Hoàn tiền giao dịch',
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi hoàn tiền');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-xl border border-zinc-200 w-full max-w-md overflow-hidden text-zinc-900">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <h3 className="font-bold text-base text-zinc-900">Hoàn tiền giao dịch</h3>
          <button 
            type="button"
            onClick={onClose} 
            className="text-zinc-400 hover:text-zinc-600 p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-medium">
              {errorMsg}
            </div>
          )}

          {/* Tóm tắt */}
          <div className="bg-zinc-50 p-3.5 rounded-xl space-y-1.5 text-xs border border-zinc-100 text-zinc-600">
            <div className="flex justify-between">
              <span>Mã giao dịch:</span>
              <span className="font-mono text-zinc-900 font-semibold">{formatShortId(transaction.id)}</span>
            </div>
            <div className="flex justify-between">
              <span>Số tiền thanh toán:</span>
              <span className="font-semibold text-zinc-900">{formatVND(transaction.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span>Đã hoàn trước đó:</span>
              <span className="text-zinc-900 font-semibold">{formatVND(totalRefunded)}</span>
            </div>
            <div className="flex justify-between border-t border-zinc-200 pt-1.5 font-medium">
              <span className="text-zinc-700">Có thể hoàn tối đa:</span>
              <span className="text-emerald-700 font-bold">{formatVND(remainingAmount)}</span>
            </div>
          </div>

          {/* Số tiền hoàn */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-zinc-700">Số tiền hoàn:</label>
              <button
                type="button"
                onClick={() => setAmount(remainingAmount)}
                className="text-[11px] text-emerald-700 hover:underline font-medium cursor-pointer"
              >
                Hoàn tất cả
              </button>
            </div>
            <input
              type="number"
              value={amount || ''}
              onChange={(e) => setAmount(Number(e.target.value))}
              max={remainingAmount}
              min={1000}
              className="w-full px-3.5 py-2.5 bg-white text-zinc-900 font-bold border border-zinc-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-2xs"
            />
          </div>

          {/* Lý do */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Lý do hoàn tiền:</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-zinc-900 border border-zinc-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-2xs"
              placeholder="Nhập lý do..."
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 border border-zinc-200 text-zinc-600 text-xs font-semibold rounded-xl hover:bg-zinc-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || remainingAmount <= 0}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận hoàn tiền'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
