# IT4409 – Ex3 Fullstack RBAC

Hệ thống quản lý người dùng và phân quyền RBAC.

- **Backend:** Express 5 + Mongoose 9, nằm trong `backend/`.
- **Frontend:** React 18 dạng UMD trong một file `frontend/index.html`.
- **Kiểm thử:** Postman collection T01–T24 trong `postman/`.

```
backend/      API /api/v1 (server.js, routes/, middleware/, models/, utils/, seed.js)
frontend/     index.html (React UMD + Babel standalone + Axios)
postman/      IT4409-Ex3-RBAC.postman_collection.json, RBAC-online.postman_environment.json
render.yaml   Render Blueprint cho Backend
.github/workflows/pages.yml   Triển khai frontend/ lên GitHub Pages
```

## 1. Chạy ở máy local

Yêu cầu Node.js ≥ 20 và một cluster MongoDB Atlas.

1. Tạo cấu hình:

   ```bash
   cd backend
   cp .env.example .env
   npm ci
   ```

2. Điền `backend/.env`. File này đã nằm trong `.gitignore`, không commit.

   | Biến | Ý nghĩa |
   |---|---|
   | `MONGODB_URI` | Chuỗi kết nối Atlas, có tên database, ví dụ `.../it4409_rbac` |
   | `JWT_SECRET` | Chuỗi ngẫu nhiên dài. Sinh bằng `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `ACCESS_TOKEN_TTL` | Thời hạn token, tính bằng giây (3600) |
   | `CORS_ORIGINS` | `http://127.0.0.1:5500,http://localhost:5500` |
   | `PORT` | 3001 |

3. Sửa dữ liệu mẫu trong `seed.js`, rồi chạy:

   ```bash
   npm run seed
   npm run dev
   ```

   Mảng `USERS` cần sửa:
   - email của bạn;
   - họ tên thành viên nhóm và các bạn ngồi cạnh.

   Chạy `npm run seed` sẽ **xóa toàn bộ** dữ liệu cũ rồi tạo lại.

4. Mở `frontend/index.html` bằng Live Server (cổng 5500).
   - Khi chạy ở `localhost`/`127.0.0.1`, Frontend tự gọi `http://localhost:3001/api/v1`.
   - Không mở bằng `file://`: origin `null` sẽ bị CORS chặn.

## 2. Triển khai online (Render + GitHub Pages)

### 2.1. MongoDB Atlas

**Network Access → Add IP Address → `0.0.0.0/0`**. Atlas chỉ nhận kết nối từ IP trong danh sách. Cách đơn giản nhất để Render kết nối được là mở cho mọi IP. Cách chặt hơn: chỉ thêm các outbound IP mà Render liệt kê cho service.

### 2.2. Đẩy mã lên GitHub

Thư mục `rbac-app/` là gốc repository. Commit theo từng bước công việc thật, với thông điệp rõ ràng. Báo cáo yêu cầu ≥ 10 commit có nội dung.

### 2.3. Backend trên Render

1. Mở https://render.com/deploy?repo=https://github.com/ethanngo88/IT4409_Assignment08 (hoặc Render Dashboard → **New → Blueprint** → chọn repo).
   - Render đọc `render.yaml`: `rootDir: backend`, build `npm ci`, start `node server.js`, Node 22.
2. Nhập biến được hỏi: `MONGODB_URI` (chuỗi kết nối Atlas).
   - `CORS_ORIGINS` đã khai báo sẵn trong `render.yaml` (xem 2.5).
   - `JWT_SECRET` do Render tự sinh. `PORT` do Render tự cấp.
3. Khi deploy xong, mở `https://it4409-rbac-ethanngo88.onrender.com/api/v1/permissions`. Kết quả phải là `401 UNAUTHENTICATED` dạng JSON, nghĩa là server đã chạy.
4. Seed dữ liệu lên Atlas bằng máy local: `npm run seed`, dùng đúng `MONGODB_URI` đó.

### 2.4. Frontend trên GitHub Pages

1. `frontend/index.html` đã trỏ tới `https://it4409-rbac-ethanngo88.onrender.com/api/v1`. Nếu đổi tên service trên Render, sửa dòng `API_BASE`.
2. Trên GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push lên nhánh `main`. Workflow `Deploy frontend to GitHub Pages` sẽ đưa trang lên https://ethanngo88.github.io/IT4409_Assignment08/.

### 2.5. Nối hai phía (CORS)

`render.yaml` đã đặt:

```
CORS_ORIGINS=https://ethanngo88.github.io
```

Chỉ ghi origin: scheme + host, **không** có `/IT4409_Assignment08` và không có dấu `/` ở cuối. Nếu đổi giá trị trên Render → Environment, Render sẽ tự deploy lại.

### 2.6. Postman trên bản online

1. Import `postman/IT4409-Ex3-RBAC.postman_collection.json` và `postman/RBAC-online.postman_environment.json`.
2. Environment đã đặt sẵn `baseUrl` = `https://it4409-rbac-ethanngo88.onrender.com/api/v1`.
3. Chạy **Collection Runner** trên toàn bộ collection, theo đúng thứ tự thư mục.
   - Collection tự đăng nhập bằng các tài khoản `gv.*`, tự tạo rồi dọn dữ liệu thử, nên chạy lại được nhiều lần.
   - Trên Render Free, request đầu tiên sau khi server ngủ có thể mất vài chục giây. Hãy gọi thử một request trước khi chạy.

## 3. Tài khoản kiểm tra (tạo bởi `seed.js`)

| Vai trò | Email | Mật khẩu |
|---|---|---|
| super-admin | gv.admin@it4409.test | GvAdmin@2026 |
| user-manager | gv.manager@it4409.test | GvManager@2026 |
| auditor | gv.auditor@it4409.test | GvAuditor@2026 |
| member | gv.member@it4409.test | GvMember@2026 |

## 4. Checklist cho báo cáo (tự làm trên bản online)

Phải chụp và đo trên bản thật của bạn. Che mật khẩu, `MONGODB_URI`, `JWT_SECRET` và token; với token chỉ để lộ khoảng 10 ký tự đầu.

### Ảnh chụp màn hình

| Ảnh | Nội dung |
|---|---|
| S00 | Sơ đồ triển khai tự vẽ: trình duyệt → GitHub Pages; trình duyệt → Render (HTTPS, CORS) → MongoDB Atlas |
| S01 | Render: service đang chạy, lần deploy gần nhất thấy commit hash |
| S02 | Atlas: Network Access và collection `users` |
| S03–S11 | Ảnh theo mô tả trong từng khung của báo cáo |
| S12 | DevTools → Network: request OPTIONS trước một PATCH/DELETE, thấy các header `Access-Control-Allow-*` |
| S13 | DevTools → Network: header `Authorization: Bearer …` |
| S14 | DevTools → Toggle device toolbar, chiều rộng < 768px |
| S15 | Kết quả Collection Runner với URL online |

### Mục 5.5: số liệu đo

Mở DevTools → Network, tick **Disable cache**. Ghi các số sau:

- **Thời gian chờ server thức dậy:** để server nghỉ > 15 phút rồi gọi request đầu tiên, ghi thời gian chờ.
- **Thời gian và kích thước response:** ghi cột *Time* và *Size* cho `POST /auth/tokens`, `GET /users?page=1&limit=10` và `GET /users?page=1&limit=100`.
- **Số preflight:** lọc `Method = OPTIONS` khi mở trang Người dùng rồi khóa 1 người, và đếm số request.
