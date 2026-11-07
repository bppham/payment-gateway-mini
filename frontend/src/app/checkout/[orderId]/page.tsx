'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ordersService } from '@/services/orders.service';
import { paymentsService } from '@/services/payments.service';
import { Order } from '@/types/order';
import { formatVND } from '@/utils/format';
import { ShieldCheck, CreditCard, ArrowRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

function CheckoutContent() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.orderId as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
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

      // Fintech Best-Practice: Tự sinh Idempotency-Key ở Client chống click đúp
      const idempotencyKey = crypto.randomUUID();

      const res = await paymentsService.createPayment(
        {
          orderId: order.id,
          provider: 'MOCK',
        },
        idempotencyKey,
      );

      // Chuyển hướng khách sang trang cổng thanh toán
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (pageError || !order) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center">
          <p className="text-red-600 font-medium mb-4">{pageError || 'Không tìm thấy đơn hàng'}</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-200 cursor-pointer"
          >
            Về Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Nếu đơn đã thanh toán rồi
  if (order.status === 'PAID') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Đơn hàng này đã được thanh toán!</h2>
          <p className="text-sm text-slate-500">Mã đơn: {order.orderCode}</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
          >
            Vào Merchant Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-10 flex items-center justify-center font-sans text-slate-900">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
        
        {/* Header Checkout */}
        <div className="bg-indigo-600 p-6 md:p-8 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider font-semibold opacity-80">Cổng Thanh Toán Demo</span>
            <div className="flex items-center gap-1.5 text-xs bg-indigo-500/40 px-3 py-1 rounded-full backdrop-blur-sm">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Bảo mật 256-bit</span>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-xs opacity-75">Tổng tiền thanh toán</p>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mt-1">
              {formatVND(order.amount)}
            </h1>
          </div>
        </div>

        {/* Chi tiết đơn hàng */}
        <div className="p-6 md:p-8 space-y-6">
          {payError && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{payError}</span>
            </div>
          )}

          <div className="bg-slate-50 p-4 rounded-2xl space-y-2 border border-slate-100 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Mã đơn hàng:</span>
              <span className="font-mono text-slate-900 font-bold">{order.orderCode}</span>
            </div>
            <div className="flex justify-between">
              <span>Nội dung:</span>
              <span className="font-medium text-slate-900">{order.description || 'Thanh toán đơn hàng'}</span>
            </div>
          </div>

          {/* Chọn phương thức thanh toán */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
              Phương thức thanh toán
            </label>
            <div className="border-2 border-indigo-600 bg-indigo-50/30 rounded-2xl p-4 flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Mock Payment Gateway</h4>
                  <p className="text-xs text-slate-500">Cổng thanh toán giả lập (Sandbox Test)</p>
                </div>
              </div>
              <span className="w-4 h-4 rounded-full border-4 border-indigo-600 bg-white" />
            </div>
          </div>

          {/* Nút bấm Thanh toán */}
          <button
            onClick={handlePay}
            disabled={paying}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 text-base cursor-pointer"
          >
            {paying ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Đang kết nối cổng thanh toán...</span>
              </>
            ) : (
              <>
                <span>Thanh toán ngay</span>
                <ArrowRight className="w-5 h-5" />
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
