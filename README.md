# To-Do List API

REST API cho ứng dụng To-Do List, dùng ExpressJS 5 và MySQL 8. Có đăng ký, đăng nhập bằng JWT và `authMiddleware` bảo vệ các API.

## Cài đặt

Cần Node.js 20 trở lên và MySQL 8.

```bash
npm install
cp .env.example .env
```

Mở `.env`, điền `DB_PASSWORD` và `JWT_SECRET`. Nếu máy chưa có MySQL, có thể chạy bằng Docker:

```bash
docker compose up -d
```

Lần đầu MySQL cần khoảng nửa phút để khởi động. Sau đó tạo database, tạo bảng và chạy server:

```bash
npm run db:init
npm run dev
```

## API

Địa chỉ gốc: `http://localhost:3000/api`

| Method | Đường dẫn | Cần token | Chức năng |
| --- | --- | --- | --- |
| POST | `/auth/register` | | Đăng ký: `name`, `email`, `password` |
| POST | `/auth/login` | | Đăng nhập: `email`, `password` |
| GET | `/auth/me` | ✓ | Thông tin người đang đăng nhập |
| GET | `/todos` | ✓ | Danh sách; lọc và phân trang bằng `?completed=true&page=1&limit=20` |
| POST | `/todos` | ✓ | Tạo: `title`, `description`, `completed` |
| GET | `/todos/:id` | ✓ | Xem một công việc |
| PATCH | `/todos/:id` | ✓ | Sửa một hoặc nhiều trường |
| DELETE | `/todos/:id` | ✓ | Xóa |

Đăng ký và đăng nhập trả về `token`. Với các API cần token, gửi kèm header:

```
Authorization: Bearer <token>
```

Ví dụ:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"An","email":"an@example.com","password":"matkhau123"}'

curl -X POST http://localhost:3000/api/todos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"title":"Học ExpressJS"}'
```

Khi có lỗi, API trả về `{ "message": "..." }`, kèm `errors` theo từng trường nếu dữ liệu không hợp lệ.

| Mã | Ý nghĩa |
| --- | --- |
| 400 | Dữ liệu không hợp lệ |
| 401 | Chưa đăng nhập, token sai hoặc hết hạn |
| 404 | Không tìm thấy, hoặc công việc thuộc về người khác |
| 409 | Email đã được sử dụng |

## Cấu trúc

```
server.js            Khởi động server
database/            Cấu trúc bảng và script khởi tạo
src/config/          Biến môi trường, kết nối MySQL
src/routes/          Khai báo đường dẫn
src/middlewares/     authMiddleware, xử lý lỗi
src/controllers/     Xử lý đăng ký, đăng nhập và công việc
src/utils/           Kiểm tra dữ liệu, lớp lỗi
tests/               Kiểm thử API
```

## Kiểm thử

```bash
npm test
```

Kiểm thử cần MySQL đang chạy và dùng database riêng `todo_api_test`.
