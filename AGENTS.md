# <tên project>

Monorepo npm workspaces: `apps/` (ứng dụng), `packages/` (dùng chung, hợp đồng API).

## Lệnh (chạy ở thư mục gốc)

`npm test`, `npm run build`, `npm run typecheck`, `npm run format:check` (sửa bằng `npm run format`), `npm run lint`, `npm run check` (Fallow), `npm run check:imports`. CI chạy đúng các lệnh này, chạy qua trước khi mở PR.

`npm run test:mutation` (StrykerJS) đo test có bắt được lỗi không: chạy tay khi cần, chậm, giữ `concurrency: 1`, không nằm trong CI.

## Quy tắc

- App và package TypeScript phải có script `typecheck` và `tsconfig` kế thừa `tsconfig.base.json` (test trong `tests/` kiểm).
- Cấu trúc app theo bulletproof-react: `src/{app,components,features,hooks,lib,stores,types,utils,config}`, chỉ tạo thư mục thật sự dùng.
- Chiều import: shared → features → app. Feature không import feature khác; `apps/*` không import lẫn nhau; `packages/*` không import `apps/*`. Luật nằm ở `.dependency-cruiser.cjs`.
- Commit theo Conventional Commits, scope là khu vực: `fix(tasks): ...`
- Kiểm dữ liệu ở ranh giới (API, form, biến môi trường).
- Database: đọc [docs/database.md](docs/database.md) trước khi tạo hoặc sửa bảng; thêm database mới thì viết ADR.

## Quy trình làm việc

Vai trò: người quản lý (chủ repo) ra yêu cầu, ưu tiên, duyệt và merge. Trợ lý (người hoặc AI) làm và mở PR.

1. **Yêu cầu:** ai cũng được báo bug hay đề xuất (GitHub Issues). Người quản lý làm rõ, ghi tiêu chí hoàn thành (bug thì kèm cách tái hiện) và xếp ưu tiên. Thiếu thông tin thì chưa nhận làm.
2. **Nhánh:** tạo từ `main` mới nhất, đặt tên `feat/…`, `fix/…`, `chore/…`, `docs/…`; sống ngắn, PR nhỏ. Không commit thẳng vào `main`, không force-push `main`.
3. **Trước khi mở PR:** các lệnh ở mục "Lệnh" phải qua.
4. **PR:** ghi thay đổi gì, đã kiểm tra gì, chỗ nào cần để ý.
5. **Duyệt:** PR nào cũng được duyệt, trả lời trong 1 ngày.
6. **Merge:** chỉ khi CI xanh và người quản lý đồng ý. Trợ lý không tự merge nếu chưa được bảo.
7. **Họp:** 1 buổi cả nhóm mỗi tuần, thêm họp theo project khi cần.

### Danh nghĩa commit của trợ lý AI

`git commit --author="Developer Assistant <developer-assistant@example.invalid>"`, committer giữ git config của máy. Không thêm dòng `Co-Authored-By` hay "Generated with".

## Quyết định kiến trúc (ADR)

Đổi kiến trúc, nền tảng, thư viện chính, database hoặc hợp đồng theo cách phá vỡ: viết ADR từ `docs/adr/0000-mau.md` **trước khi code**, người quản lý duyệt. Số tăng dần, không dùng lại. ADR đã chấp nhận thì không sửa nội dung; đổi ý thì viết ADR mới và ghi "thay thế bởi" vào cái cũ. Trợ lý AI phải đọc `docs/adr/` trước khi đề xuất đổi hướng.

## Secret và kết nối

- **Không bao giờ đọc hay in** secret, file môi trường thật, token, thông tin tài khoản; không lách hook. Chi tiết: [docs/secrets.md](docs/secrets.md).
- Thêm endpoint, cookie, CORS, WebSocket hoặc gọi ra ngoài: đọc [docs/connections.md](docs/connections.md).

## Quy tắc đặt tên

| Thứ | Quy tắc | Ví dụ |
|---|---|---|
| File, thư mục | kebab-case | `task-list.tsx` (trừ tên framework bắt buộc) |
| Component, type | PascalCase | `TaskList`, `Task` |
| Hàm, biến | camelCase, hàm = động từ + danh từ | `listTasks` |
| Hằng toàn cục | CONSTANT_CASE | `MAX_TASKS` |
| Hook | `use…` | `useTasks` |
| Hàm xử lý sự kiện / prop nhận nó | `handle…` / `on…` | `handleToggle` / `onToggle` |
| Route handler (API) | `handle` + động từ + danh từ | `handleListTasks` |
| Biến boolean | `is`, `has`, `can`, `should` (trừ prop UI và field trong hợp đồng API) | `isOnlyOpen` |

`npm run lint` chặn kiểu chữ và tiền tố boolean. Tên file, động từ, `handle`/`on` do người duyệt kiểm.

Động từ, dùng thống nhất: `get` (một), `list` (nhiều), `create`, `update`, `delete`, `toggle`, `to…` (đổi dạng), `parse`, `validate`. Không dùng tên chung chung (`data`, `handleData`, `process`, `doStuff`).

## Comment và sửa lỗi

Gặp một lỗi hoặc một lời giải thích phải lặp lại, chặn theo thứ tự: (1) sửa cấu trúc hoặc kiểu để không viết sai được, (2) luật lint trong CI, (3) test, (4) cuối cùng mới là comment.

Comment chỉ ghi "vì sao" mà code không nói được, một dòng.

| Comment | Xử lý |
|---|---|
| Kể lại code đang làm gì | Xoá, đặt tên rõ hơn |
| Lý do, ràng buộc bên ngoài | Giữ |
| Bào chữa cho cách làm tạm | Sửa luôn; chưa được thì `shortcut: <giới hạn>, <khi nào nâng cấp>` |
| Code bị comment lại | Xoá |
| `TODO`, `FIXME`, `HACK`, `XXX` | Tạo issue rồi xoá (lint chặn) |

`@ts-ignore` bị cấm; `@ts-expect-error` phải ghi lý do.

## Thuật toán và hiệu năng

Việc xử lý dữ liệu lớn hoặc có yêu cầu tốc độ, ghi vào PR: cỡ dữ liệu, độ phức tạp, phương án đã so, kết quả đo. Ưu tiên thuật toán hoặc thư viện đã được kiểm chứng; test trường hợp biên; logic khó thì so với một bản vét cạn. Chưa biết cỡ dữ liệu thì hỏi trước.

## Commit, duyệt và merge

**Commit** khi xong một bước có nghĩa và code vẫn chạy được. Một commit một việc. Không commit secret, `.dev.vars`, `node_modules`.

**Cỡ PR:** một thay đổi trọn vẹn, nhắm dưới 300 dòng (không tính lockfile); to hơn thì tách. Test đi cùng PR, không để "bổ sung sau". Refactor tách riêng khỏi thay đổi hành vi.

**Duyệt:** đồng ý khi PR làm code tốt lên rõ ràng, không đòi hoàn hảo. Góp ý không bắt buộc ghi đầu dòng `Nit:`.

**Nên merge** khi đủ cả:
- CI xanh.
- Người quản lý đã đọc "Vì sao làm cách này" và "Cần để ý khi duyệt".
- Đúng việc được yêu cầu, không kèm thứ ngoài lề.
- Đổi giao diện hoặc hành vi: đã chạy thử thật.
- Đổi kiến trúc hoặc database: đã có ADR.

**Chưa merge** khi: CI đỏ hoặc đang chạy; phần quan trọng ghi "chưa thử"; đổi API mà chưa sửa hợp đồng trong `packages/`; chưa hiểu PR làm gì.

**Xong** nghĩa là: đã duyệt, test qua, tài liệu đã cập nhật, đã merge, CI trên `main` xanh, nhánh đã xoá.

## Sự cố

Viết postmortem từ `docs/postmortem/0000-mau.md` khi: mất dữ liệu, người dùng bị ảnh hưởng, hoặc phải rollback. Không đổ lỗi cho người; tìm nguyên nhân ở hệ thống và quy trình.

## Tham khảo

[Google eng-practices](https://google.github.io/eng-practices/), [Google SRE: postmortem](https://sre.google/sre-book/postmortem-culture/), [Microsoft playbook: definition of done](https://microsoft.github.io/code-with-engineering-playbook/agile-development/team-agreements/definition-of-done/), [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow). Con số 300 dòng và thời gian duyệt 1 ngày là của project này.

## An toàn

PR đụng tới tiền, đăng nhập, phân quyền, dữ liệu cá nhân, webhook, database hoặc endpoint công khai: làm theo [docs/safety.md](docs/safety.md), thiết kế trước khi code.
