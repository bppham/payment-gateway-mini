'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ordersService } from '@/services/orders.service';
import { formatVND } from '@/utils/format';
import { X, Loader2 } from 'lucide-react';

interface CreateOrderModalProps {
  onClose: () => void;
}

export function CreateOrderModal({ onClose }: CreateOrderModalProps) {
  const router = useRouter();
  const [amount, setAmount] = useState<number>(250000);
  const [description, setDescription] = useState<string>('Thanh toán đơn hàng demo');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const quickAmounts = [50000, 100000, 250000, 500000, 1000000];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setErrorMsg('Vui lòng nhập số tiền hợp lệ');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg(null);

      const newOrder = await ordersService.createOrder({
        userId: 'USER_' + Math.random().toString(36).slice(2, 7).toUpperCase(),
        amount: Number(amount),
        description: description.trim() || 'Thanh toán đơn hàng',
      });

      router.push(`/checkout/${newOrder.id}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi tạo đơn hàng');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-xl border border-zinc-200 w-full max-w-md overflow-hidden text-zinc-900">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <h3 className="font-bold text-base text-zinc-900">Tạo đơn hàng mới</h3>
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

          {/* Ô nhập số tiền */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Số tiền thanh toán:
            </label>
            <div className="relative">
              <input
                type="number"
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value))}
                min={1000}
                step={1000}
                required
                className="w-full px-3.5 py-2.5 bg-white text-zinc-900 font-bold text-base border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-2xs"
                placeholder="Nhập số tiền..."
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">
                {formatVND(amount)}
              </span>
            </div>

            {/* Quick chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {quickAmounts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(q)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    amount === q
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-500 font-semibold'
                      : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  {formatVND(q)}
                </button>
              ))}
            </div>
          </div>

          {/* Ô nhập mô tả */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Mô tả đơn hàng:
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-zinc-900 text-sm border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-2xs"
              placeholder="Nhập tên mặt hàng / dịch vụ..."
            />
          </div>

          {/* Nút hành động */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-zinc-200 text-zinc-600 text-xs font-semibold rounded-xl hover:bg-zinc-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || amount <= 0}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-2xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tạo...</span>
                </>
              ) : (
                <span>Tiếp tục thanh toán</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
