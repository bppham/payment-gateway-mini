'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ordersService } from '@/services/orders.service';
import { formatVND } from '@/utils/format';
import { Copy, Check, Loader2 } from 'lucide-react';

function SepayContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const orderId = searchParams.get('orderId') || '';
  const orderCode = searchParams.get('orderCode') || '';
  const amount = Number(searchParams.get('amount') || 0);
  const transferContent = searchParams.get('content') || orderCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const qrUrl = searchParams.get('qr') || '';

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(900); // 15 phút
  const [isSimulating, setIsSimulating] = useState(false);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  // Polling trạng thái đơn hàng mỗi 2s
  useEffect(() => {
    if (!orderId) return;

    let isMounted = true;
    const pollInterval = setInterval(async () => {
      try {
        const order = await ordersService.getOrderById(orderId);
        if (order.status === 'PAID' && isMounted) {
          clearInterval(pollInterval);
          router.push(`/payment-result?orderId=${orderId}&orderCode=${orderCode}&status=success`);
        }
      } catch {
        // bỏ qua lỗi tạm thời
      }
    }, 2000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
    };
  }, [orderId, orderCode, router]);

  // Giả lập webhook tiền vào (dành cho kiểm thử)
  const handleSimulateWebhook = async () => {
    try {
      setIsSimulating(true);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';
      await fetch(`${apiUrl}/webhooks/sepay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: Math.floor(Math.random() * 1000000),
          gateway: 'Vietcombank',
          accountNumber: '0000000001',
          content: transferContent,
          transferType: 'in',
          transferAmount: amount,
          referenceCode: `VCB.${Date.now()}`,
        }),
      });
    } catch {
      // bỏ qua
    } finally {
      setIsSimulating(false);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="min-h-[85vh] p-4 sm:p-8 flex items-center justify-center font-sans text-zinc-900">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-sm border border-zinc-200 overflow-hidden">
        
        {/* Header */}
        <div className="p-6 text-center border-b border-zinc-100 bg-zinc-50/50">
          <p className="text-xs text-zinc-500 font-medium">Số tiền thanh toán</p>
          <h1 className="text-3xl font-extrabold text-emerald-700 tracking-tight mt-0.5">
            {formatVND(amount)}
          </h1>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            Hết hạn trong: <span className="font-semibold text-zinc-700">{formattedTime}</span>
          </p>
        </div>

        {/* Nội dung thanh toán */}
        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Ảnh mã QR */}
          <div className="flex flex-col items-center">
            <div className="p-3 bg-white border border-zinc-200 rounded-2xl shadow-2xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrUrl}
                alt="VietQR"
                className="w-48 h-48 sm:w-56 sm:h-56 object-contain rounded-xl"
              />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 mt-2.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Đang chờ nhận tiền chuyển khoản...</span>
            </div>
          </div>

          {/* Chi tiết tài khoản */}
          <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-200/80 space-y-2.5 text-xs">
            
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Ngân hàng:</span>
              <span className="font-semibold text-zinc-900">Vietcombank</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Số tài khoản:</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold text-zinc-900">0000000001</span>
                <button
                  onClick={() => copyToClipboard('0000000001', 'acc')}
                  className="text-zinc-400 hover:text-zinc-700 p-0.5 rounded cursor-pointer"
                  title="Sao chép"
                >
                  {copiedField === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Chủ tài khoản:</span>
              <span className="font-semibold text-zinc-900">HO KINH DOANH TEST 1356</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Số tiền:</span>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-emerald-700">{formatVND(amount)}</span>
                <button
                  onClick={() => copyToClipboard(String(amount), 'amount')}
                  className="text-zinc-400 hover:text-zinc-700 p-0.5 rounded cursor-pointer"
                  title="Sao chép"
                >
                  {copiedField === 'amount' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-zinc-200">
              <span className="text-zinc-500 font-medium">Nội dung chuyển khoản:</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold text-zinc-900 bg-white px-2 py-0.5 rounded border border-zinc-200">
                  {transferContent}
                </span>
                <button
                  onClick={() => copyToClipboard(transferContent, 'content')}
                  className="text-zinc-400 hover:text-zinc-700 p-0.5 rounded cursor-pointer"
                  title="Sao chép nội dung"
                >
                  {copiedField === 'content' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

          </div>

          <p className="text-[11px] text-zinc-400 text-center">
            * Vui lòng giữ nguyên nội dung chuyển khoản để hệ thống tự động xác nhận đơn hàng.
          </p>

          {/* Nút mô phỏng kín đáo cho dev */}
          <div className="pt-2 text-center">
            <button
              onClick={handleSimulateWebhook}
              disabled={isSimulating}
              className="text-xs text-zinc-400 hover:text-zinc-600 underline transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSimulating ? 'Đang gửi tín hiệu...' : '⚡ Mô phỏng chuyển khoản thành công (Test)'}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}

export default function SepayCheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[80vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    }>
      <SepayContent />
    </Suspense>
  );
}
