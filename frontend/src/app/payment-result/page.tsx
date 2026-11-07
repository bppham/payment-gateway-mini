'use client';

import { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

function PaymentResultContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const status = searchParams.get('status');
  const orderCode = searchParams.get('orderCode');

  const isSuccess = status === 'success';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-lg border border-slate-200 text-center space-y-6">
        <div className="flex justify-center">
          {isSuccess ? (
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10" />
            </div>
          ) : (
            <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center">
              <XCircle className="w-10 h-10" />
            </div>
          )}
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {isSuccess ? 'Thanh toán thành công!' : 'Thanh toán thất bại / Đã hủy'}
          </h2>
          {orderCode && <p className="text-xs text-slate-500 mt-1">Mã đơn hàng: {orderCode}</p>}
        </div>

        <p className="text-sm text-slate-600">
          {isSuccess
            ? 'Webhook đã được RabbitMQ xử lý, tiền đã được ghi nhận vào Sổ cái kế toán kép (Double-Entry Ledger).'
            : 'Giao dịch chưa được hoàn tất.'}
        </p>

        <button
          onClick={() => router.push('/dashboard')}
          className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Vào Merchant Dashboard xem tiền nhảy</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        Đang tải kết quả...
      </div>
    }>
      <PaymentResultContent />
    </Suspense>
  );
}
