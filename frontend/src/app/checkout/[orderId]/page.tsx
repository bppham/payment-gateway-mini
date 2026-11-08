'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ordersService } from '@/services/orders.service';
import { paymentsService } from '@/services/payments.service';
import { Order } from '@/types/order';
import { formatVND } from '@/utils/format';
import { QrCode, CreditCard, ArrowRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

function CheckoutContent() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.orderId as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<'SEPAY' | 'MOCK'>('SEPAY');
  const [pageError, setPageError] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    ordersService
      .getOrderById(orderId)
      .then(setOrder)
      .catch((err) => setPageError(err.message || 'Không tìm thấy đơn hàng'))
      .finally(() => setLoading(false));
  }, [orderId]);

  const handlePay = async () => {
    if (!order) return;

    try {
      setPaying(true);
      setPayError(null);

      const idempotencyKey = crypto.randomUUID();

      const res = await paymentsService.createPayment(
        {
          orderId: order.id,
          provider: selectedProvider,
        },
        idempotencyKey,
      );

      if (res.paymentUrl) {
        window.location.href = res.paymentUrl;
      }
    } catch (err: any) {
      setPayError(err.message || 'Lỗi khi khởi tạo thanh toán');
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (pageError || !order) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-zinc-200 max-w-sm w-full text-center">
          <p className="text-red-600 font-medium text-sm mb-4">{pageError || 'Không tìm thấy đơn hàng'}</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-zinc-100 text-zinc-700 rounded-xl text-xs font-semibold hover:bg-zinc-200 cursor-pointer"
          >
            Về Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (order.status === 'PAID') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-zinc-200 max-w-sm w-full text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <h2 className="text-lg font-bold text-zinc-900">Đơn hàng đã được thanh toán</h2>
          <p className="text-xs text-zinc-500 font-mono">{order.orderCode}</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 cursor-pointer mt-2"
          >
            Quay về Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] p-4 sm:p-8 flex items-center justify-center font-sans text-zinc-900">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-zinc-200/90 overflow-hidden">
        
        {/* Header Thanh toán */}
        <div className="p-6 border-b border-zinc-100 bg-zinc-50/50">
          <p className="text-xs text-zinc-500 font-medium">Tổng tiền thanh toán</p>
          <h1 className="text-3xl font-extrabold text-emerald-700 tracking-tight mt-1">
            {formatVND(order.amount)}
          </h1>
          <div className="mt-3 pt-3 border-t border-zinc-200/60 flex items-center justify-between text-xs text-zinc-600">
            <span>Mã đơn: <strong className="font-mono text-zinc-900">{order.orderCode}</strong></span>
            <span className="text-zinc-500 truncate max-w-[160px]">{order.description || 'Thanh toán'}</span>
          </div>
        </div>

        {/* Lựa chọn phương thức thanh toán */}
        <div className="p-6 space-y-5">
          {payError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{payError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-2.5">
              Phương thức thanh toán
            </label>
            <div className="space-y-2.5">
              
              {/* Option 1: SePay VietQR */}
              <div
                onClick={() => setSelectedProvider('SEPAY')}
                className={`border-2 rounded-xl p-3.5 flex items-center justify-between cursor-pointer transition-colors ${
                  selectedProvider === 'SEPAY'
                    ? 'border-emerald-600 bg-emerald-50/30'
                    : 'border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900">Chuyển khoản VietQR</h4>
                    <p className="text-xs text-zinc-500">Quét mã qua app ngân hàng bất kỳ</p>
                  </div>
                </div>
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    selectedProvider === 'SEPAY'
                      ? 'border-emerald-600 bg-emerald-600'
                      : 'border-zinc-300'
                  }`}
                >
                  {selectedProvider === 'SEPAY' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>

              {/* Option 2: Mock Gateway */}
              <div
                onClick={() => setSelectedProvider('MOCK')}
                className={`border-2 rounded-xl p-3.5 flex items-center justify-between cursor-pointer transition-colors ${
                  selectedProvider === 'MOCK'
                    ? 'border-emerald-600 bg-emerald-50/30'
                    : 'border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-zinc-700 text-white flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900">Cổng giả lập</h4>
                    <p className="text-xs text-zinc-500">Sandbox Test</p>
                  </div>
                </div>
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    selectedProvider === 'MOCK'
                      ? 'border-emerald-600 bg-emerald-600'
                      : 'border-zinc-300'
                  }`}
                >
                  {selectedProvider === 'MOCK' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>

            </div>
          </div>

          {/* Nút bấm Thanh toán */}
          <button
            onClick={handlePay}
            disabled={paying}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50 text-sm cursor-pointer"
          >
            {paying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              <>
                <span>Thanh toán ngay</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[80vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
