'use client';

import { useState } from 'react';
import { PaymentTransaction } from '@/types/payment';
import { paymentsService } from '@/services/payments.service';
import { formatVND, formatShortId } from '@/utils/format';
import { X, RotateCcw, AlertCircle } from 'lucide-react';

interface RefundModalProps {
  transaction: PaymentTransaction;
  onClose: () => void;
  onSuccess: () => void;
}

export function RefundModal({ transaction, onClose, onSuccess }: RefundModalProps) {
  const totalRefunded = transaction.refunds?.reduce((sum, r) => sum + r.amount, 0) || 0;
  const remainingAmount = transaction.amount - totalRefunded;

  const [amount, setAmount] = useState<number>(remainingAmount);
  const [reason, setReason] = useState<string>('Khách hàng yêu cầu hoàn trả');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || amount > remainingAmount) {
      setErrorMsg(`Số tiền hoàn phải từ 1 đến ${formatVND(remainingAmount)}`);
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg(null);
      await paymentsService.refund(transaction.id, { amount, reason });
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi hoàn tiền');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden text-slate-900">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2 text-slate-900 font-bold">
            <RotateCcw className="w-5 h-5 text-indigo-600" />
            <span>Hoàn tiền giao dịch</span>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="text-slate-400 hover:text-slate-700 transition-colors p-1 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Tóm tắt giao dịch */}
          <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-xs border border-slate-100">
            <div className="flex justify-between text-slate-600">
              <span>Mã giao dịch:</span>
              <span className="font-mono text-slate-900 font-bold">{formatShortId(transaction.id)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Số tiền gốc:</span>
              <span className="font-bold text-slate-900">{formatVND(transaction.amount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Đã hoàn trước đó:</span>
              <span className="text-amber-600 font-bold">{formatVND(totalRefunded)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold">
              <span className="text-slate-700">Còn có thể hoàn tối đa:</span>
              <span className="text-emerald-600 font-bold text-sm">{formatVND(remainingAmount)}</span>
            </div>
          </div>

          {/* Ô nhập số tiền */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold text-slate-700">Số tiền hoàn (VND):</label>
              <button
                type="button"
                onClick={() => setAmount(remainingAmount)}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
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
              className="w-full px-3.5 py-2.5 bg-white text-slate-900 font-bold border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm"
              placeholder="Nhập số tiền..."
            />
          </div>

          {/* Ô nhập lý do */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Lý do hoàn tiền:</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-400 shadow-sm"
              placeholder="Nhập lý do hoàn tiền..."
            />
          </div>

          {/* Nút hành động */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 border border-slate-200 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || remainingAmount <= 0}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all shadow-md disabled:opacity-50 active:scale-95"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận hoàn tiền'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
