# Quy trình an toàn: thanh toán, dữ liệu, tải

Áp dụng khi PR đụng tới **tiền, đăng nhập, phân quyền, dữ liệu cá nhân, webhook, database hoặc endpoint công khai**. PR khác bỏ qua.

## 1. Thiết kế (trước khi code, ghi vào ADR)

Trả lời [4 câu của OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html):
1. Đang làm gì? Vẽ đường đi của dữ liệu và tiền.
2. Cái gì có thể sai? Thử: gọi lặp, gọi đồng thời, sai thứ tự, đứt giữa chừng, người dùng sửa id hoặc số tiền, bên thứ ba chậm hoặc trả sai.
3. Làm gì với từng cái: chặn, bỏ tính năng, chuyển rủi ro, hay chấp nhận (ai chấp nhận).
4. Đủ chưa? Người quản lý duyệt.

## 2. Dữ liệu và ACID

- D1 **không có** transaction tương tác: đọc rồi mới ghi là sai khi gọi đồng thời ([D1](https://developers.cloudflare.com/d1/best-practices/query-d1/)).
- Nhiều lệnh phải cùng thành công: `batch()`. Bất biến đặt trong schema (`CHECK`, `UNIQUE`, khoá ngoại) để vi phạm là huỷ cả lô.
- **Bẫy:** `UPDATE … WHERE balance >= ?` khớp 0 dòng vẫn là thành công, lệnh sau trong lô vẫn chạy.

```ts
// balance có CHECK (balance >= 0), payments.idempotency_key là UNIQUE
await env.DB.batch([
  env.DB.prepare('INSERT INTO payments (account_id, amount, idempotency_key) VALUES (?, ?, ?)').bind(accountId, amount, key),
  env.DB.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').bind(amount, accountId),
]);
```

- Lỗi vì trùng khoá: trả lại kết quả cũ; cùng khoá mà khác tham số thì từ chối.
- Đọc để quyết định về tiền khi có read replica: `withSession('first-primary')`.

## 3. Thanh toán

- **Không để dữ liệu thẻ đi qua server**: dùng trang hoặc thành phần thanh toán của cổng, để giảm phạm vi PCI DSS ([Stripe](https://docs.stripe.com/security/guide)).
- Tiền là số nguyên theo đơn vị nhỏ nhất, kèm mã tiền tệ. Không dùng số thực. Giá tính ở server, không tin số client gửi.
- Gọi cổng thanh toán: tạo và **lưu** idempotency key trước lần gọi đầu, thử lại dùng đúng key đó ([Stripe](https://docs.stripe.com/api/idempotent_requests)).
- Webhook ([Stripe](https://docs.stripe.com/webhooks)):
  - Kiểm chữ ký trên **body thô**, có giới hạn thời gian.
  - Trùng là bình thường: lưu id sự kiện `UNIQUE`.
  - Thứ tự không đảm bảo: thiếu gì thì hỏi lại API.
  - Trả 2xx nhanh, việc nặng làm sau.
- Trạng thái đơn hàng chỉ đổi theo webhook đã kiểm, không theo trang chuyển hướng của trình duyệt.
- Cổng Việt Nam (VNPay, MoMo, payOS): **chưa nghiên cứu**; đọc tài liệu chính thức về chữ ký và IPN trước khi dùng.

## 4. Rate limit và thử lại

- Endpoint đăng nhập, thanh toán, gửi mail phải có rate limit theo **id người dùng**, không chỉ theo IP.
- [Binding rate limit của Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) chỉ **xấp xỉ**, tính riêng từng địa điểm (chu kỳ 10 hoặc 60 giây). Cần chính xác toàn cục: Durable Object.
- Vượt hạn: 429 kèm `Retry-After`.
- Gọi ra ngoài luôn có timeout. Chỉ thử lại thao tác idempotent, ở **một** tầng, có backoff, jitter và giới hạn số lần ([AWS](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter)).

## 5. Bảo mật

Soát theo [OWASP API Top 10](https://api-security.owasp.org/editions/2023/en/0x11-t10). Hay sót nhất:
- Mỗi lần truy cập một đối tượng phải kiểm **người này có quyền với id này**.
- Chỉ nhận và trả các field cho phép.
- Dữ liệu từ bên thứ ba cũng là dữ liệu không tin cậy.
- Secret: `wrangler secret put`, `.dev.vars` không commit, không để trong `vars`.
- Log **không** chứa mật khẩu, token, khoá, dữ liệu thẻ hay tài khoản ngân hàng ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)).

## 6. Bài thử bắt buộc

Có test tự động cho từng trường hợp liên quan:
- [ ] Cùng một yêu cầu gửi 2 lần: chỉ tính tiền 1 lần.
- [ ] Nhiều yêu cầu đồng thời: không âm số dư, không bán quá.
- [ ] Không đủ tiền hoặc lỗi giữa chừng: không còn bản ghi dở.
- [ ] Webhook: sai chữ ký, quá hạn, trùng, sai thứ tự.
- [ ] Người dùng A không đọc hay sửa được dữ liệu của B.
- [ ] Vượt rate limit trả 429.
- [ ] Cổng thanh toán timeout hoặc trả 500.

Thử bằng sandbox của cổng (thẻ thử, [test clock](https://docs.stripe.com/billing/testing/test-clocks) cho gia hạn). **Không load test vào sandbox của cổng**.

Trước khi mở cho người dùng: load test bằng [k6](https://grafana.com/docs/k6/latest/testing-guides/test-types/) trên staging và database riêng: smoke, rồi tải trung bình, rồi spike.

## 7. Phát hành

- Ghi bookmark trước migration: `wrangler d1 time-travel info <db>`. Khôi phục **ghi đè** database, giao dịch sau mốc đó sẽ mất: phải đối soát lại với cổng.
- Thay đổi rủi ro: [deploy từng phần](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/gradual-deployments/), xem lỗi, rồi mới tăng. Biết trước lệnh rollback.
- Migration phải chạy được với cả bản code cũ và mới.

## 8. Vận hành

- Đặt ít mục tiêu đo được ([SLO](https://sre.google/sre-book/service-level-objectives/)): tỉ lệ thanh toán thành công, webhook xử lý kịp, độ trễ p99. Mức cụ thể do sản phẩm quyết.
- Đối soát định kỳ giữa database và cổng thanh toán.
- Sự cố: postmortem theo `postmortem/0000-mau.md`, thêm bài thử tái hiện.

## Giới hạn của tài liệu này

Không thay cho kiểm toán PCI DSS, tư vấn pháp lý hay kiểm thử xâm nhập. Quy định riêng về thanh toán và dữ liệu cá nhân ở Việt Nam chưa được nghiên cứu.
