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
    <div className="min-h-[80vh] flex items-center justify-center p-4 font-sans text-zinc-900">
      <div className="max-w-sm w-full bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-zinc-200 text-center space-y-5">
        
        {/* Biểu tượng trạng thái */}
        <div className="flex justify-center">
          {isSuccess ? (
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center border border-emerald-100">
              <CheckCircle2 className="w-10 h-10" />
            </div>
          ) : (
            <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center border border-red-100">
              <XCircle className="w-10 h-10" />
            </div>
          )}
        </div>

        {/* Tiêu đề */}
        <div>
          <h2 className="text-xl font-bold text-zinc-900">
            {isSuccess ? 'Thanh toán thành công' : 'Thanh toán không thành công'}
          </h2>
          {orderCode && (
            <p className="mt-1 text-xs text-zinc-500 font-mono">
              Mã đơn: <span className="font-semibold text-zinc-700">{orderCode}</span>
            </p>
          )}
        </div>

        {/* Nút quay lại */}
        <div className="pt-2">
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm rounded-xl transition-colors shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Quay về Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center text-zinc-400 text-xs">
          Đang tải kết quả...
        </div>
      }
    >
      <PaymentResultContent />
    </Suspense>
  );
}
