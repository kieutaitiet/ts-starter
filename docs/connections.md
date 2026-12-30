# Kết nối: HTTPS, CORS, cookie, WebSocket, webhook

Đọc khi thêm endpoint, gọi ra ngoài, đăng nhập hoặc kênh realtime. Webhook và rate limit thanh toán: xem `safety.md`.

## HTTPS / TLS ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html))
- TLS 1.3, cho phép 1.2; tắt 1.0 và 1.1. Trang chuyển HTTP sang HTTPS bằng 301; API từ chối HTTP.
- HSTS: bắt đầu `max-age=86400`, ổn rồi mới tăng. `preload` gần như không gỡ được ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Strict_Transport_Security_Cheat_Sheet.html)).

## Header ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html))
`Content-Security-Policy` (có `frame-ancestors`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` tắt thứ không dùng, `Cache-Control: no-store` cho dữ liệu nhạy cảm.

## CORS ([MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS))
- Ghi rõ origin được phép, kèm `Vary: Origin`. `*` chỉ cho dữ liệu công khai, không dùng cùng cookie.
- CORS chỉ ràng buộc trình duyệt, **không thay cho xác thực**.

## Cookie và CSRF
- Phiên đăng nhập: `__Host-` + `Secure; HttpOnly; SameSite=Lax` (hoặc `Strict`), chỉ chứa mã ngẫu nhiên; đổi mã sau khi đăng nhập ([MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies)).
- GET không được đổi dữ liệu. Dùng cookie thì phải chống CSRF: token, hoặc kiểm `Origin` / `Sec-Fetch-Site` ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)).

## WebSocket ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html))
- Chỉ `wss://`. Kiểm `Origin` theo danh sách cho phép ở mỗi lần bắt tay.
- Token gửi ở tin đầu tiên, không để trong URL. Kiểm quyền cho **từng hành động**.
- Tin nhắn là dữ liệu không tin cậy: giới hạn cỡ (khoảng 64KB) và tần suất. Đăng xuất thì đóng kết nối.
- Client nối lại có backoff và jitter. Trên Cloudflare dùng Durable Object với hibernation ([tài liệu](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)); deploy sẽ ngắt kết nối.

## Phía front-end
- Mọi `fetch` có timeout (`AbortSignal.timeout`), có trạng thái tải, lỗi và thử lại.
- Kiểm dữ liệu nhận về đúng hợp đồng.
- Chỉ gắn token vào địa chỉ API của mình.
