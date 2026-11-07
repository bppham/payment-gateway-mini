'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ordersService } from '@/services/orders.service';
import { formatVND } from '@/utils/format';
import { X, ShoppingBag, Loader2, AlertCircle, Sparkles } from 'lucide-react';

interface CreateOrderModalProps {
  onClose: () => void;
}

export function CreateOrderModal({ onClose }: CreateOrderModalProps) {
  const router = useRouter();
  const [amount, setAmount] = useState<number>(250000);
  const [description, setDescription] = useState<string>('Khóa học Microservices Fintech');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Các nút chọn nhanh số tiền tiện lợi
  const quickAmounts = [50000, 100000, 250000, 500000, 1000000];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setErrorMsg('Vui lòng nhập số tiền lớn hơn 0 VND');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg(null);

      const newOrder = await ordersService.createOrder({
        userId: 'USER_' + Math.random().toString(36).slice(2, 7).toUpperCase(),
        amount: Number(amount),
        description: description.trim() || 'Thanh toán đơn hàng demo',
      });

      // Chuyển hướng ngay sang trang Checkout của đơn vừa tạo
      router.push(`/checkout/${newOrder.id}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi tạo đơn hàng');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden text-slate-900">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2 text-slate-900 font-bold">
            <ShoppingBag className="w-5 h-5 text-indigo-600" />
            <span>Tạo đơn hàng mới & Thanh toán</span>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="text-slate-400 hover:text-slate-700 transition-colors p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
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

          {/* Ô nhập số tiền */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Số tiền thanh toán (VND):
            </label>
            <div className="relative">
              <input
                type="number"
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value))}
                min={1000}
                step={1000}
                required
                className="w-full px-4 py-3 bg-white text-slate-900 font-bold text-lg border border-slate-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm"
                placeholder="Nhập số tiền..."
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                {formatVND(amount)}
              </span>
            </div>

            {/* Quick chips chọn nhanh */}
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {quickAmounts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(q)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                    amount === q
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {formatVND(q)}
                </button>
              ))}
            </div>
          </div>

          {/* Ô nhập mô tả / tên sản phẩm */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Tên mặt hàng / Mô tả đơn:
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-400 shadow-sm"
              placeholder="VD: Mua MacBook, Áo thun, Khóa học..."
            />
          </div>

          {/* Nút hành động */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 border border-slate-200 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || !amount || amount <= 0}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all shadow-md disabled:opacity-50 active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tạo đơn...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Tạo đơn & Đi đến thanh toán</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

