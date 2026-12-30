# Quy tắc database (SQLite / Cloudflare D1)

Đọc trước khi tạo hoặc sửa bảng. Cột "Nguồn" ghi "quy ước" là lựa chọn của project, không phải chuẩn.

## Đặt tên

| Thứ | Quy tắc | Ví dụ | Nguồn |
|---|---|---|---|
| Chung | `snake_case` chữ thường, tiếng Anh, không trùng từ khoá, không cần dấu ngoặc kép | `due_date` | [SQLite keywords](https://www.sqlite.org/lang_keywords.html) |
| Bảng | số nhiều | `users`, `tasks` | quy ước (giống ví dụ của D1) |
| Bảng nối | hai tên bảng, hoặc tên nghiệp vụ | `project_members` | quy ước |
| Khoá chính | `id` | `tasks.id` | quy ước ([sqlstyle](https://www.sqlstyle.guide/) khuyên tránh `id`) |
| Khoá ngoại | tên bảng số ít + `_id` | `project_id` | quy ước |
| Boolean | `is_` / `has_` / `can_` | `is_done` | quy ước |
| Thời điểm | `_at` | `created_at` | quy ước |
| Index | `idx_<bảng>_<cột>` | `idx_tasks_project_id` | [D1](https://developers.cloudflare.com/d1/best-practices/use-indexes/) |
| Index unique | `uidx_<bảng>_<cột>` | `uidx_users_email` | quy ước |

## Cấu trúc bảng

```sql
CREATE TABLE tasks (
  id         INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  title      TEXT    NOT NULL CHECK (length(title) > 0),
  is_done    INTEGER NOT NULL DEFAULT 0 CHECK (is_done IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE INDEX idx_tasks_project_id ON tasks (project_id);
PRAGMA optimize;
```

- Bảng nào cũng `STRICT`, có `id INTEGER PRIMARY KEY`, `created_at`, `updated_at`. `updated_at` do code cập nhật.
- Không dùng `AUTOINCREMENT` trừ khi cấm tái sử dụng id đã xoá ([SQLite](https://www.sqlite.org/autoinc.html)).
- Id số tăng dần thì đoán được: lộ ra URL công khai phải kiểm quyền, hoặc thêm cột mã ngẫu nhiên.
- Không có kiểu boolean và ngày giờ: boolean là `INTEGER` 0/1, thời điểm là giây Unix (UTC).
- Mặc định `NOT NULL`. Khoá ngoại ghi rõ `ON DELETE`.
- Khoá ngoại và cột hay lọc thì tạo index; không tạo index là tiền tố của index khác. Kiểm bằng `EXPLAIN QUERY PLAN`.
- Không xoá mềm mặc định; cần thì thêm `deleted_at`.

## Migration

- Tạo bằng `wrangler d1 migrations create <db> <mo_ta>`, file trong `migrations/`, mỗi file một thay đổi.
- Đã áp lên remote thì **không sửa**, viết file mới.
- Thử `--local` trước, rồi mới `--remote` (không hoàn tác được).
- Dựng lại bảng có khoá ngoại: `PRAGMA defer_foreign_keys = on`.
- Khôi phục bằng [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/): 7 ngày (Free), 30 ngày (Paid); ghi đè cả database. Cần giữ lâu hơn thì export riêng.

## Truy vấn

- Luôn `prepare().bind()`, không nối chuỗi SQL.
- Nhiều lệnh phải cùng thành công: `batch()`. Không viết `BEGIN`/`COMMIT`.
- Tối đa 100 tham số mỗi truy vấn; danh sách dài dùng `json_each(?)` ([giới hạn](https://developers.cloudflare.com/d1/platform/limits/)).
- Liệt kê cột cần lấy, không `SELECT *`.

## Đặt ở đâu

SQL nằm trong `src/features/<feature>/repository.ts`. Mỗi feature sở hữu bảng của mình, feature khác không query thẳng. Tên cột (`is_done`) được đổi sang tên trong hợp đồng API (`done`, `isDone`) tại repository.
