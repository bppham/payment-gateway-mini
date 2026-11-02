// Format tiền Việt Nam Đồng (vd: 500.000 ₫)
export function formatVND(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

// Format ngày giờ Việt Nam (vd: 14:30 - 03/11/2026)
export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - ${d.toLocaleDateString('vi-VN')}`;
}

// Rút gọn UUID (vd: 7a14b3c0...)
export function formatShortId(id: string): string {
  if (!id) return '';
  return id.length > 12 ? `${id.slice(0, 8)}...` : id;
}
