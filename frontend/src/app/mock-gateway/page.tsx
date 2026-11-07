'use client';

import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { apiRequest } from '@/utils/api';
import { formatVND } from '@/utils/format';
import { CheckCircle2, Loader2, QrCode } from 'lucide-react';

function MockGatewayContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');

  const [processing, setProcessing] = useState(false);

  // Giải mã token giả định từ query string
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
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-400">
        Token thanh toán không hợp lệ!
      </div>
    );
  }

  // Khách bấm "Xác nhận thanh toán thành công"
  const handleSuccess = async () => {
    try {
      setProcessing(true);
      // Bắn Webhook trực tiếp sang Backend (giả lập cổng thanh toán gọi Webhook)
      await apiRequest('/webhooks/mock', {
        method: 'POST',
        body: JSON.stringify({
          transactionId: payload?.txId,
          providerTransactionId: `MOCK_TX_${Date.now()}`,
          status: 'payment.succeeded',
        }),
      });

      // Chờ 1 giây cho RabbitMQ xử lý xong rồi redirect về trang kết quả
      setTimeout(() => {
        router.push(`/payment-result?status=success&orderCode=${payload?.orderCode}`);
      }, 800);
    } catch {
      alert('Lỗi gửi Webhook!');
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-800 rounded-3xl p-8 border border-slate-700 shadow-2xl text-center space-y-6">
        <div className="inline-flex p-3 rounded-2xl bg-indigo-500/10 text-indigo-400">
          <QrCode className="w-10 h-10" />
        </div>

        <div>
          <span className="text-xs uppercase tracking-wider text-indigo-400 font-bold">MOCK PAYMENT GATEWAY</span>
          <h2 className="text-2xl font-bold mt-1">Xác Nhận Thanh Toán</h2>
          <p className="text-xs text-slate-400 mt-1">Mã đơn: {payload.orderCode}</p>
        </div>

        <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-700">
          <p className="text-xs text-slate-400">Số tiền cần thanh toán</p>
          <p className="text-3xl font-extrabold text-emerald-400 mt-1">{formatVND(payload.amount)}</p>
        </div>

        <div className="space-y-3 pt-2">
          <button
            onClick={handleSuccess}
            disabled={processing}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {processing ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
            <span>Giả lập Thanh toán Thành công</span>
          </button>

          <button
            onClick={() => router.push(`/payment-result?status=failed&orderCode=${payload?.orderCode}`)}
            disabled={processing}
            className="w-full py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 font-semibold rounded-xl text-sm transition-all"
          >
            Hủy bỏ giao dịch
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MockGatewayPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-400">
        Đang tải cổng thanh toán...
      </div>
    }>
      <MockGatewayContent />
    </Suspense>
  );
}
