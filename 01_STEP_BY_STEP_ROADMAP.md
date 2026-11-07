# HƯỚNG DẪN TRIỂN KHAI PAYMENT GATEWAY (STEP-BY-STEP)

Tài liệu này vạch ra lộ trình thực chiến từ con số 0 đến một hệ thống Payment Gateway / Orchestrator hoàn chỉnh với **Next.js**, **NestJS**, **PostgreSQL**, **Redis** và **RabbitMQ**.

---

## 🗺️ TỔNG QUAN TIẾN ĐỘ DỰ ÁN

```
[Phase 1: Setup Môi trường & Infra] ────────────► [ HOÀN THÀNH ✅ ]
       │
       ▼
[Phase 2: Database Schema & Migration] ─────────► [ HOÀN THÀNH ✅ ]
       │
       ▼
[Phase 3: Core Payment Engine (Strategy)] ──────► [ HOÀN THÀNH ✅ ]
       │
       ▼
[Phase 4: Idempotency & Distributed Lock] ──────► [ HOÀN THÀNH ✅ ]
       │
       ▼
[Phase 5: Webhook Ingestion & RabbitMQ Queue] ──► [ HOÀN THÀNH ✅ ]
       │
       ▼
[Phase 6: Double-Entry Ledger & Refund Flow] ───► [ HOÀN THÀNH ✅ ]
       │
       ▼
[Phase 7: Next.js Frontend & Merchant Dashboard] ─► [ ĐANG THỰC HIỆN 🔄 ]
       │   └── Dashboard + Refund Modal: [ HOÀN THÀNH ✅ ]
       │   └── Checkout Flow: [ ĐANG CHỜ ]
       ▼
[Phase 8: Tích hợp Cổng thực tế SePay (VietQR)] ─► [ MỚI BỔ SUNG 💳 ]
```

---

## GIAI ĐOẠN 1: SETUP MÔI TRƯỜNG & HẠ TẦNG (INFRASTRUCTURE) [✅ ĐÃ XONG]

### Mục tiêu:
Dựng sẵn database PostgreSQL, Redis và RabbitMQ thông qua Docker Compose.

### Các thành phần đã triển khai:
1. **`docker-compose.yml`**:
   - **PostgreSQL 16** (port `5432`): Database chính lưu đơn hàng, giao dịch, sổ cái.
   - **Redis 7** (port `6379`): Quản lý Idempotency Key, Distributed Lock.
   - **Redis Insight** (port `8001`): Giao diện web xem key Redis trực quan.
   - **RabbitMQ 3 Management** (port `5672` cho AMQP, `15672` cho Web UI): Hàng đợi xử lý Webhook bất đồng bộ.
2. **Khởi tạo Backend (NestJS)**:
   - Cài đặt: `class-validator`, `class-transformer`, `@nestjs/config`.
   - Chuẩn hoá `main.ts` với Global ValidationPipe, CORS, API Prefix (`/api/v1`).
   - Chuẩn hoá Response toàn cục với `TransformInterceptor`.

---

## GIAI ĐOẠN 2: DATABASE SCHEMA & MIGRATION [✅ ĐÃ XONG]

### Mục tiêu:
Thiết lập toàn bộ cấu trúc bảng tài chính vào PostgreSQL bằng Prisma ORM.

### Các thành phần đã triển khai:
1. Khởi tạo Prisma 6 trong thư mục `backend/`.
2. Định nghĩa 6 bảng cốt lõi trong `prisma/schema.prisma`:
   - `orders`: Quản lý đơn hàng gốc.
   - `payment_transactions`: Vòng đời từng lượt thanh toán (kèm `idempotency_key` UNIQUE, `provider`).
   - `webhook_events`: Lưu vết raw payload và trạng thái xử lý webhook kèm index chống trùng.
   - `refunds`: Quản lý yêu cầu hoàn tiền.
   - `ledger_accounts`: Bảng danh mục tài khoản kế toán.
   - `ledger_entries`: Bảng ghi chép bút toán Nợ/Có (Debit/Credit).
3. Chạy migration thành công: `20261031031719_init_payment_schema`.
4. Tạo `@Global()` `PrismaModule` & `PrismaService` dùng chung toàn app.

---

## GIAI ĐOẠN 3: PAYMENT CORE ENGINE & STRATEGY PATTERN [✅ ĐÃ XONG]

### Mục tiêu:
Xây dựng kiến trúc module linh hoạt, cho phép cắm/rút nhiều cổng thanh toán mà không sửa core logic.

### Các thành phần đã triển khai:
1. `OrdersModule`: API tạo đơn hàng (`POST /orders`) và xem chi tiết đơn (`GET /orders/:id`).
2. Interface chuẩn `IPaymentProvider` (`src/modules/providers/payment-provider.interface.ts`).
3. `MockPaymentProvider` (`mock.provider.ts`): Cổng giả lập chạy offline sinh link thanh toán.
4. `PaymentsModule`:
   - `POST /payments`: Nhận `orderId` $\to$ Kiểm tra trạng thái đơn $\to$ Tạo giao dịch `INITIATED` $\to$ Gọi Provider sinh URL thanh toán.

---

## GIAI ĐOẠN 4: IDEMPOTENCY & REDIS CACHE [✅ ĐÃ XONG]

### Mục tiêu:
Bảo đảm tính toàn vẹn tài chính, chống tấn công race-condition hoặc người dùng click đúp nút thanh toán.

### Các thành phần đã triển khai:
1. `RedisModule` & `RedisService` kết nối đến Redis Docker.
2. Custom Decorator `@Idempotent({ ttl: 86400 })`.
3. `IdempotencyInterceptor`:
   - Kiểm tra Redis key `idemp:{key}`.
   - Trạng thái `PROCESSING` $\to$ Báo lỗi `409 Conflict`.
   - Cache hit $\to$ Trả về kết quả cũ ngay tức thì (< 3ms) mà không gọi Database.
   - Giao dịch mới $\to$ Đặt lock `SET NX EX 120`, thực thi và lưu kết quả vào Redis.

---

## GIAI ĐOẠN 5: XỬ LÝ WEBHOOK VÀ HÀNG ĐỢI RABBITMQ [🔄 ĐANG THỰC HIỆN]

### Mục tiêu:
Xử lý kết quả thanh toán từ đối tác gửi về một cách chịu lỗi (Fault-tolerant), phản hồi 200 OK ngay lập tức và xử lý ngầm qua RabbitMQ.

### Các bước thực hiện:
1. **Endpoint tiếp nhận Webhook (`POST /api/v1/webhooks/:provider`)**:
   - Nhận payload và chữ ký HMAC.
   - Lưu vào bảng `webhook_events` với trạng thái `RECEIVED`.
   - Bắn message vào RabbitMQ Exchange: `payment.webhook.exchange` với Routing Key `payment.webhook.received`.
   - Phản hồi `200 OK` ngay lập tức trong 20ms cho cổng thanh toán.
2. **RabbitMQ Consumer / Worker**:
   - Lắng nghe Queue `payment.webhook.queue`.
   - Lấy message ra xử lý:
     - Chuyển trạng thái `payment_transactions` từ `INITIATED` $\to$ `SUCCESS` hoặc `FAILED`.
     - Cập nhật trạng thái `orders` thành `PAID`.
     - Xác nhận đã xử lý xong bằng tín hiệu `channel.ack(msg)`.
   - Cấu hình **Dead Letter Exchange (DLX)**: Nếu xử lý lỗi quá số lần quy định, tự động chuyển vào `payment.webhook.dlq` để can thiệp thủ công.

---

## GIAI ĐOẠN 6: SỔ CÁI KÉP (LEDGER) & HOÀN TIỀN (REFUND)

### Mục tiêu:
Quản lý dòng tiền minh bạch, phục vụ đối soát và hỗ trợ hoàn tiền.

### Các bước thực hiện:
1. **Xây dựng `LedgerService`**:
   - Hàm `recordPaymentSuccess(txId, amount, fee)`:
     - `DEBIT`: Tài khoản Cổng thanh toán (Tổng tiền khách trả).
     - `CREDIT`: Tài khoản Doanh thu người bán (Tiền thực nhận).
     - `CREDIT`: Tài khoản Chi phí cổng (Tiền phí).
   - Kiểm tra cân bằng: Tổng `DEBIT` phải luôn bằng Tổng `CREDIT`.
2. **Xây dựng Luồng Refund**:
   - Endpoint: `POST /api/v1/payments/:id/refund`.
   - Kiểm tra số tiền hoàn không vượt quá số tiền giao dịch gốc.
   - Gọi Provider Refund API (Mock/VNPay/Stripe).
   - Ghi bút toán đảo vào Ledger (`DEBIT` Doanh thu, `CREDIT` Cổng thanh toán).

---

## GIAI ĐOẠN 7: GIAO DIỆN NEXT.JS & DASHBOARD

### Mục tiêu:
Tạo sản phẩm trực quan, có thể demo và đính kèm video/screenshot vào CV/Portfolio.

### Các bước thực hiện:
1. **Checkout Flow (`/checkout/[orderId]`)**:
   - Hiển thị thông tin đơn hàng, tổng tiền.
   - Cho phép chọn cổng thanh toán: VNPay (QR Code), MoMo, Stripe, Mock.
   - Nút thanh toán được bảo vệ bởi Idempotency Key tự sinh từ client.
   - Cơ chế Polling / SSE cập nhật trạng thái "Thanh toán thành công" theo thời gian thực.
2. **Merchant Dashboard (`/dashboard`)**:
   - Thống kê doanh thu theo ngày/tháng.
   - Bảng lịch sử giao dịch (Search theo mã đơn, lọc theo trạng thái, lọc theo cổng).
   - Nút bấm xem raw webhook log để debug.
   - Nút bấm thực hiện hoàn tiền (Refund modal).

---

## GIAI ĐOẠN 8: TÍCH HỢP CỔNG THANH TOÁN THỰC TẾ SEPAY (VIETQR AUTOMATION) [💳 MỚI]

### Mục tiêu:
Nâng tầm dự án từ cổng giả lập (Mock) thành một **hệ thống xử lý dòng tiền thực tế tại Việt Nam**. Khách quét mã VietQR từ bất kỳ App ngân hàng nào (MBBank, Vietcombank, Techcombank, MoMo...) ➔ SePay bắt biến động số dư theo thời gian thực (1-3s) ➔ Bắn Webhook vào NestJS ➔ RabbitMQ xử lý ➔ Sổ cái tự động nhảy số doanh thu!

### Kiến trúc triển khai (Chuẩn Strategy Pattern):
1. **Mở rộng Prisma Schema & Provider**:
   - Bổ sung giá trị `SEPAY` vào enum `PaymentProvider` trong `schema.prisma`.
   - Tạo `SepayPaymentProvider` implements `IPaymentProvider`:
     - Tự động sinh link ảnh VietQR động: `https://qr.sepay.vn/img?acc=${acc}&bank=${bank}&amount=${amount}&des=SEPAY_${orderId}`.
     - Cung cấp mã đơn hàng nhận diện duy nhất trong nội dung chuyển khoản (`content`).
2. **Bảo mật & Webhook Ingestion (`POST /api/v1/webhooks/sepay`)**:
   - Xác thực Webhook bằng Header `Authorization: Apikey ${SEPAY_API_KEY}`.
   - Lưu raw payload vào bảng `webhook_events` (chống trùng lặp - Idempotent Webhook).
   - Đẩy sự kiện bất đồng bộ vào RabbitMQ Queue `payment_webhook_queue` và phản hồi 200 OK ngay trong ~10ms.
3. **RabbitMQ Consumer xử lý giao dịch thực tế**:
   - Tách lấy `orderId` từ nội dung chuyển khoản (`content`).
   - Kiểm tra đối soát số tiền chuyển (`transferAmount`) có khớp với số tiền đơn hàng hay không.
   - Chuyển trạng thái Order sang `PAID`, Transaction sang `SUCCESS`.
   - Ghi bút toán sổ cái kép (Double-Entry Ledger):
     - `DEBIT`: `ACC_GATEWAY_CLEARING` (Tài sản thực nhận vào tài khoản ngân hàng).
     - `CREDIT`: `ACC_MERCHANT_REVENUE` (Doanh thu của cửa hàng).
4. **Kiểm thử thực chiến (Live Testing)**:
   - Dùng App ngân hàng quét mã QR chuyển thật 2.000đ - 10.000đ (hoặc dùng tính năng Giả lập biến động số dư trên SePay Dashboard).
   - Quan sát tiền chuyển thành công và thẻ KPI Doanh thu trên Merchant Dashboard tự động tăng lên!
