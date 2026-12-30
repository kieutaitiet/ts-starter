# Secret và `.env`

## Agent (AI) không được
- Đọc hoặc in `.env*`, `.dev.vars*`, file khoá (`*.pem`), token, mật khẩu, thông tin tài khoản.
- Đưa secret vào chat, log, commit, PR, lệnh, URL.
- Lách hook. Cần giá trị thật thì người dùng tự làm; agent chỉ cần biết **tên biến** (xem `.env.example`).

Chặn bằng `permissions.deny` và hook `.claude/hooks/secret-guard.cjs`. Đây là rào chắn theo mẫu chữ, **lách được** (ví dụ script tự đọc file). Bảo vệ thật: không để secret production trên máy dev.

## `.env`
- Commit `.env.example` (tên biến, giá trị giả). Không commit file thật.
- **Mọi thứ gửi xuống trình duyệt hoặc app đều công khai.** `VITE_…` ([Vite](https://vite.dev/guide/env-and-mode)) và `NEXT_PUBLIC_…` ([Next.js](https://nextjs.org/docs/app/guides/environment-variables)) bị nhúng vào bundle: không để key bí mật. Cần key bí mật thì gọi qua backend.
- Workers: `wrangler secret put`, local dùng `.dev.vars`, không để trong `vars`.
- Kiểm biến môi trường lúc khởi động, thiếu thì báo lỗi nêu tên, không in giá trị.
- Mỗi môi trường một key riêng, quyền tối thiểu.

## Lỡ lộ secret
1. **Thu hồi và cấp mới ngay.** Xoá khỏi file hay lịch sử git là chưa đủ.
2. Xem log có ai dùng không, viết postmortem.

GitHub push protection cho repo private cần gói trả phí ([tài liệu](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection)), đừng coi là mặc định có.
Nguồn chung: [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
