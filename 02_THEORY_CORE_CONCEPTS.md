# LÝ THUYẾT VÀ KIẾN THỨC CỐT LÕI VỀ PAYMENT GATEWAY

Tài liệu này tổng hợp toàn bộ nền tảng lý thuyết chuyên sâu về hệ thống thanh toán, kiến trúc hướng sự kiện (Event-Driven với RabbitMQ), bảo mật và bộ câu hỏi phỏng vấn thực tế để bạn tự tin trình bày trong CV và phỏng vấn.

---

## 1. TỔNG QUAN HỆ SINH THÁI THANH TOÁN (PAYMENT ECOSYSTEM)

Để hiểu rõ vai trò của hệ thống mình đang làm, bạn cần phân biệt các thực thể:

*   **Cardholder / Buyer:** Người mua hàng, sở hữu thẻ/ví.
*   **Merchant:** Người bán hàng (trang web/app thương mại điện tử của bạn).
*   **Payment Gateway (Cổng thanh toán):** Cầu nối thu thập thông tin thanh toán từ người dùng một cách bảo mật, mã hoá và chuyển tiếp đến Processor (VD: Cổng của bạn, Stripe, VNPay, MoMo).
*   **Payment Processor:** Đơn vị xử lý giao dịch kỹ thuật giữa Gateway, ngân hàng và tổ chức thẻ (Visa, Mastercard, Napas).
*   **Acquiring Bank (Ngân hàng thanh toán/Ngân hàng chấp nhận):** Ngân hàng đại diện cho Merchant để nhận tiền vào tài khoản.
*   **Issuing Bank (Ngân hàng phát hành):** Ngân hàng cấp thẻ/tài khoản cho người mua, kiểm tra số dư và quyết định duyệt/từ chối giao dịch.

---

## 2. TÍNH BẤT BIẾN (IDEMPOTENCY)

### 2.1. Idempotency là gì?
Một thao tác được gọi là **Idempotent** nếu việc thực hiện thao tác đó một lần hay nhiều lần liên tiếp với cùng dữ liệu đầu vào đều mang lại **cùng một kết quả** và **không làm thay đổi trạng thái hệ thống quá một lần**.
*   Trong REST API: `GET`, `PUT`, `DELETE` về mặt lý thuyết là idempotent; còn `POST` mặc định **không** idempotent.
*   Trong thanh toán: `POST /api/v1/payments` **bắt buộc phải được biến thành idempotent**.

### 2.2. Vấn đề thực tế nếu thiếu Idempotency:
1. Khách bấm nút "Thanh toán", mạng 3G bị lag.
2. Khách sốt ruột bấm tiếp 2-3 lần nữa.
3. Nếu không có Idempotency, 3 request độc lập sẽ gửi lên server $\to$ Tạo 3 giao dịch $\to$ Khách bị trừ tiền 3 lần (**Double Charging**).

### 2.3. Giải pháp: Idempotency-Key & Redis Atomic Lock
*   **Client sinh UUID:** Client tạo ra một chuỗi ngẫu nhiên (UUID v4) và gửi kèm trong header: `Idempotency-Key: e8a91a92-3a81-4328-98e3-53235ffdb1d3`.
*   **Xử lý ở Server:**
    1. Kiểm tra trong Redis key `idemp:{idempotency_key}`.
    2. Nếu **chưa có**: Dùng lệnh `SET ... NX EX 120` (Set if Not Exists, TTL 2 phút) với trạng thái `PROCESSING`. Cho phép request tiếp tục chạy.
    3. Nếu **đang PROCESSING**: Request thứ 2 cùng key đến sẽ nhận ngay lỗi `409 Conflict` ("Giao dịch đang xử lý, vui lòng không gửi lại").
    4. Khi request 1 hoàn tất thành công: Lưu kết quả (Response Body) vào Redis key đó với TTL 24 giờ.
    5. Nếu request thứ 2 đến sau đó: Server trả về ngay kết quả đã lưu trong cache mà **không chạy lại logic trừ tiền hay tạo đơn mới**, phản hồi chỉ mất vài mili-giây.

---

## 3. CONCURRENCY & CHỐNG DOUBLE-SPENDING (CHI TIÊU KÉP)

Khi có 2 request đồng thời muốn thanh toán hoặc trừ số dư ví, nếu không có cơ chế khoá (Locking), hệ thống sẽ gặp lỗi **Race Condition**.

### 3.1. Pessimistic Locking (Khoá bi quan)
*   Dùng cơ chế khoá hàng (Row-level Lock) của Database:
    ```sql
    BEGIN;
    SELECT * FROM wallets WHERE user_id = '123' FOR UPDATE;
    -- Các request khác cùng user_id này sẽ phải đứng chờ tại đây cho đến khi COMMIT
    UPDATE wallets SET balance = balance - 100 WHERE user_id = '123';
    COMMIT;
    ```
*   **Ưu điểm:** Tuyệt đối an toàn dữ liệu.
*   **Nhược điểm:** Dễ nghẽn cổ chai (bottleneck) nếu transaction kéo dài.

### 3.2. Optimistic Locking (Khoá lạc quan)
*   Thêm cột `version INT DEFAULT 0` vào bảng:
    ```sql
    UPDATE wallets 
    SET balance = balance - 100, version = version + 1 
    WHERE id = '123' AND version = 1;
    ```
*   Nếu số hàng bị ảnh hưởng là `0` $\to$ Có người khác đã sửa trước đó $\to$ Báo lỗi hoặc thử lại (retry).

### 3.3. Distributed Locking (Redis Redlock / SETNX)
*   Khoá ở tầng ứng dụng khi scale nhiều instance backend thông qua Redis.

---

## 4. AN TOÀN VÀ ĐỘ TIN CẬY CỦA WEBHOOK (WEBHOOK RESILIENCE)

Cổng thanh toán thông báo kết quả giao dịch về hệ thống của bạn qua **Webhook (IPN - Instant Payment Notification)**. Đây là kênh không đồng bộ và có rủi ro bị kẻ gian giả mạo.

### 4.1. Xác thực chữ ký số (HMAC-SHA256 / SHA512)
*   **Nguyên lý:** Cổng thanh toán và bạn dùng chung một chuỗi bí mật (**Secret Key**).
*   Khi gửi Webhook, cổng thanh toán tính:
    $$\text{Signature} = \text{HMAC-SHA256}(\text{Raw Payload Body}, \text{Secret Key})$$
*   Server của bạn khi nhận webhook phải tự tính lại mã băm này từ raw body nhận được. Nếu khớp với Header `X-Signature` thì mới tin tưởng dữ liệu.

### 4.2. Chống Replay Attack (Tấn công phát lại)
1. **Timestamp:** Yêu cầu header `X-Timestamp`, nếu thời gian gửi lệch quá 5 phút so với giờ server $\to$ Từ chối.
2. **Deduplication:** Mỗi webhook có `provider_event_id`. Lưu `event_id` này vào DB kèm Unique Constraint. Nếu đã có thì bỏ qua.

### 4.3. At-least-once Delivery
*   Cổng thanh toán luôn áp dụng cơ chế **At-least-once**: họ sẽ gửi webhook cho đến khi nhận được status code `200 OK`. Do đó, server của bạn có thể nhận 1 webhook **nhiều lần**.
*   Server nhận phải:
    1. Trả về `200 OK` thật nhanh (dưới 100ms) sau khi xác thực chữ ký và lưu vào Queue.
    2. Đẩy vào Message Broker (RabbitMQ) để xử lý bất đồng bộ.

---

## 5. KIẾN TRÚC MESSAGE BROKER VỚI RABBITMQ

Tại sao các hệ thống lớn dùng **RabbitMQ** thay vì xử lý trực tiếp trong HTTP Request?

```
[Webhook Controller] 
        │
        ▼ (Publish message)
[RabbitMQ Exchange: payment.webhook.exchange]
        │
        ▼ (Routing key: payment.webhook.received)
[RabbitMQ Queue: payment.webhook.queue]
        │
        ▼ (Consume & Process)
[Payment Worker (NestJS)] ──(Lỗi > 3 lần)──► [Dead Letter Queue (DLQ)]
        │
        ▼ (Thành công)
[Cập nhật DB & Ledger]
```

### 5.1. Các thành phần cốt lõi trong RabbitMQ:
*   **Exchange:** "Bưu điện" trung chuyển tin nhắn. Nó nhận message từ Controller và quyết định chuyển tiếp message vào Queue nào dựa vào **Routing Key**.
*   **Queue:** Hàng đợi chứa các message chờ Worker lấy ra xử lý.
*   **Binding & Routing Key:** Cầu nối giữa Exchange và Queue (VD: `payment.webhook.received`).
*   **Ack / Nack (Acknowledgment):** 
    *   `channel.ack(msg)`: Báo cho RabbitMQ biết Worker đã xử lý thành công $\to$ RabbitMQ xóa message khỏi queue.
    *   `channel.nack(msg, false, false)`: Xử lý thất bại $\to$ Đẩy sang Dead Letter Queue.
*   **Dead Letter Exchange (DLX / DLQ):** Hàng đợi đặc biệt chứa các message bị lỗi sau khi đã retry hết số lần cho phép. Kỹ sư sẽ vào đây đọc log để xử lý thủ công, đảm bảo **không bao giờ làm rơi rụng tiền của khách**.

---

## 6. HỆ THỐNG KẾ TOÁN KÉP (DOUBLE-ENTRY BOOKKEEPING LEDGER)

Tại sao các hệ sinh thái lớn như Stripe, Uber, Grab không bao giờ dùng cột `balance` để cộng trừ tiền?

### 6.1. Rủi ro của "Single Entry" (`UPDATE balance = balance + 100`):
*   Không có lịch sử biến động chi tiết: Bạn biết hiện tại ví có 100k, nhưng không thể chứng minh 100k này đến từ đâu nếu số liệu bị lệch.
*   Rất dễ gian lận hoặc sai sót phần mềm mà không có cách nào kiểm toán (audit) ngược lại.

### 6.2. Nguyên lý Kế toán kép:
*   Mọi giao dịch kinh tế đều là **sự dịch chuyển tiền từ tài khoản này sang tài khoản khác**.
*   Quy tắc vàng: **Tổng Nợ (DEBIT) = Tổng Có (CREDIT)**.
*   Số dư của một tài khoản là **tổng sigma của toàn bộ các dòng ghi chép trong lịch sử (`SUM(amount)`)**.

### 6.3. Bảng phân loại tài khoản:
| Loại tài khoản | Tăng ghi bên | Giảm ghi bên | Ví dụ |
| :--- | :--- | :--- | :--- |
| **Asset (Tài sản)** | DEBIT | CREDIT | Tiền nằm tại Ngân hàng, Tiền tại Cổng VNPay |
| **Liability (Nợ phải trả)**| CREDIT | DEBIT | Số dư ví của khách (bạn đang nợ khách) |
| **Revenue (Doanh thu)** | CREDIT | DEBIT | Doanh thu bán hàng của Merchant |
| **Expense (Chi phí)** | DEBIT | CREDIT | Phí giao dịch phải trả cho cổng thanh toán |

*Ví dụ:* Khách thanh toán 100.000đ qua VNPay (phí 2.000đ):
*   `DEBIT` Tài khoản Tiền gửi VNPay: +100.000đ (Tài sản công ty tăng)
*   `CREDIT` Tài khoản Doanh thu: +98.000đ (Doanh thu tăng)
*   `CREDIT` Tài khoản Phí cổng: +2.000đ (Chi phí tăng)
$\implies$ Tổng Debit = Tổng Credit = 100.000đ. Cân bằng tuyệt đối!

---

## 7. BẢO MẬT & TIÊU CHUẨN PCI-DSS

*   **PCI-DSS (Payment Card Industry Data Security Standard):** Tiêu chuẩn an ninh bắt buộc dành cho bất kỳ hệ thống nào xử lý, lưu trữ hoặc truyền tải dữ liệu thẻ thanh toán.
*   **Quy tắc số 1:** Nếu không có chứng chỉ PCI-DSS Level 1:
    - **TUYỆT ĐỐI KHÔNG** lưu số thẻ đầy đủ (PAN). Chỉ được lưu 4 số cuối (`last4`) và thương hiệu thẻ (`brand`).
    - **TUYỆT ĐỐI KHÔNG** lưu mã bảo mật CVV/CVC dưới bất kỳ hình thức nào.
*   **Tokenization (Mã hoá thẻ):**
    - Client gửi số thẻ trực tiếp từ trình duyệt sang Stripe thông qua Stripe Elements.
    - Stripe trả về chuỗi `payment_method_id` (Token an toàn).
    - Server của bạn chỉ lưu `token` này.

---

## 8. BỘ CÂU HỎI PHỎNG VẤN THỰC TẾ (INTERVIEW CHEAT SHEET)

### Q1: "Làm thế nào để hệ thống của em đảm bảo không trừ tiền 2 lần khi mạng chập chờn?"
> **Trả lời:** Em kết hợp 3 tầng bảo vệ:
> 1. **Client & Redis Layer:** Bắt buộc client gửi kèm `Idempotency-Key`. Dùng Redis với lệnh `SET NX EX 120` để khoá tiến trình. Nếu có request trùng lặp đến trong lúc đang xử lý sẽ nhận lỗi 409 ngay; nếu request đến sau khi đã xong sẽ trả về cached response cũ (< 3ms).
> 2. **Database Layer:** Đặt `UNIQUE CONSTRAINT` trên cột `idempotency_key` trong bảng `payment_transactions`.
> 3. **Concurrency Control:** Dùng Redis Lock và Database Transactions khi tiến hành cập nhật trạng thái đơn hàng.

### Q2: "Nếu cổng thanh toán gửi webhook báo thành công nhưng đúng lúc đó Database của em bị quá tải thì xử lý ra sao?"
> **Trả lời:**
> 1. Webhook endpoint của em được thiết kế mỏng (thin receiver): chỉ xác thực chữ ký rồi đẩy ngay vào **RabbitMQ Exchange**, sau đó phản hồi `200 OK` cho cổng thanh toán trong vòng < 50ms.
> 2. Cổng thanh toán cũng có cơ chế At-least-once retry (gửi lại nếu server không phản hồi).
> 3. RabbitMQ giữ message an toàn trên đĩa (Durable). Khi DB hồi phục, Worker lấy message ra xử lý và chỉ gửi `ACK` khi đã commit DB transaction thành công. Nếu lỗi quá số lần quy định, message sẽ chuyển vào **Dead Letter Queue (DLQ)** để kiểm tra.

### Q3: "Tại sao em lại áp dụng Sổ cái kép (Double-entry Ledger) thay vì chỉ lưu 1 cột `balance`?"
> **Trả lời:** 
> 1. **Audit trail:** Cột `balance` có thể bị ghi đè hoặc can thiệp mà không chứng minh được tiền từ đâu ra. Bảng Ledger chỉ `INSERT`, không bao giờ `UPDATE/DELETE`, tạo ra lịch sử truy vết hoàn hảo.
> 2. **Đối soát (Reconciliation):** Khi đối soát dòng tiền với VNPay/Stripe cuối ngày, ta chỉ cần so sánh tổng số tiền ghi nhận trong tài khoản đối tác với file đối soát ngân hàng.
> 3. **Nguyên lý Nợ = Có:** Mọi sai sót làm lệch tiền đều bị phát hiện ngay lập tức vì phương trình `Tổng DEBIT = Tổng CREDIT` sẽ không cân bằng.
