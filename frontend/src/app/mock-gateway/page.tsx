'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { apiRequest } from '@/utils/api';
import { formatVND } from '@/utils/format';
import { CheckCircle2, Loader2, Clock } from 'lucide-react';

function MockGatewayContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');

  const [processing, setProcessing] = useState(false);
  const [timeLeft, setTimeLeft] = useState(900);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  let payload: { txId: string; amount: number; orderCode: string } | null = null;
  try {
    if (token) {
      payload = JSON.parse(atob(token));
    }
  } catch {
    payload = null;
  }

  if (!payload) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 font-sans">
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 text-center max-w-sm">
          <p className="text-red-600 font-semibold text-xs mb-3">Phiên thanh toán không hợp lệ</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl text-xs font-semibold"
          >
            Về Dashboard
          </button>
        </div>
      </div>
    );
  }

  const handleSuccess = async () => {
    try {
      setProcessing(true);
      await apiRequest('/webhooks/mock', {
        method: 'POST',
        body: JSON.stringify({
          transactionId: payload?.txId,
          providerTransactionId: `MOCK_TX_${Date.now()}`,
          status: 'payment.succeeded',
        }),
      });

      setTimeout(() => {
        router.push(`/payment-result?status=success&orderCode=${payload?.orderCode}`);
      }, 600);
    } catch {
      alert('Lỗi gửi Webhook');
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4 font-sans text-zinc-900">
      <div className="max-w-md w-full bg-white rounded-2xl p-6 border border-zinc-200 shadow-sm space-y-5">
        
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
              M
            </div>
            <h3 className="text-sm font-bold text-zinc-900">Cổng thanh toán giả lập</h3>
          </div>
          <div className="flex items-center gap-1 text-xs font-mono font-medium text-zinc-500">
            <Clock className="w-3.5 h-3.5 text-zinc-400" />
            <span>{formatTimer(timeLeft)}</span>
          </div>
        </div>

        <div className="text-center p-4 rounded-xl bg-zinc-50 border border-zinc-100">
          <p className="text-xs text-zinc-500 font-medium">Số tiền thanh toán</p>
          <p className="text-2xl font-bold text-emerald-700 mt-0.5">
            {formatVND(payload.amount)}
          </p>
          <p className="text-xs font-mono text-zinc-400 mt-1">Mã đơn: {payload.orderCode}</p>
        </div>

        <div className="space-y-2">
          <button
            onClick={handleSuccess}
            disabled={processing}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm rounded-xl transition-colors shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác nhận đã thanh toán</span>
              </>
            )}
          </button>

          <button
            onClick={() => router.push(`/payment-result?status=failed&orderCode=${payload?.orderCode}`)}
            disabled={processing}
            className="w-full py-2 bg-white hover:bg-zinc-50 text-zinc-500 font-medium rounded-xl text-xs transition-colors cursor-pointer"
          >
            Hủy giao dịch
          </button>
        </div>

      </div>
    </div>
  );
}

export default function MockGatewayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center text-zinc-400 text-xs">
          Đang tải...
        </div>
      }
    >
      <MockGatewayContent />
    </Suspense>
  );
}
