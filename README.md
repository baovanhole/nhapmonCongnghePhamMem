# YETI MECX — Hệ thống quản lý cuộc họp

Ứng dụng web quản lý cuộc họp, kết nối **cơ sở dữ liệu SQLite** qua backend **Node.js + Express**.
Dữ liệu (tài khoản, hồ sơ, cuộc họp, người tham gia) được lưu thật xuống database — tắt/mở lại không mất.

## Cách chạy (local, để demo)

Cần cài **Node.js** trước (bản 18 trở lên): https://nodejs.org

```bash
npm install      # cài thư viện (chạy 1 lần, cần mạng)
npm start        # khởi động server
```

Sau đó mở trình duyệt: **http://localhost:3000**

Tài khoản demo: **admin@gmail.com** / **123**

> Lần chạy đầu tiên, file `data.db` sẽ tự được tạo và nạp sẵn dữ liệu mẫu
> (7 cuộc họp, 8 nhân viên, 1 tài khoản). Sau đó chạy hoàn toàn **offline**.
> Muốn làm mới dữ liệu về ban đầu: xoá file `data.db` rồi `npm start` lại.

## Kiến trúc 3 lớp

```
Trình duyệt (public/index.html)
        │  gọi REST API bằng fetch()
        ▼
Backend Express (server.js)  ── giữ kết nối database
        │
        ▼
SQLite (data.db)  ── lưu dữ liệu
```

Vì backend Express phục vụ luôn trang HTML nên frontend và API **cùng origin**
(`/api/...`) → không cần cấu hình CORS.

## Cấu trúc thư mục

```
cuochop-app/
├── server.js         # Backend: tạo bảng, seed dữ liệu, các API
├── package.json      # Khai báo thư viện + lệnh chạy
├── public/
│   └── index.html    # Frontend (gọi API qua fetch)
└── data.db           # Database SQLite (tự tạo khi chạy lần đầu)
```

## Sơ đồ cơ sở dữ liệu (4 bảng)

- **users** — tài khoản đăng nhập + hồ sơ (`email` khoá chính, `password`, `fullName`, `phone`, `department`, `avatarUrl`)
- **employees** — danh bạ nhân viên có thể mời họp (`id`, `name`, `dept`)
- **meetings** — cuộc họp (`id`, `title`, `date`, `startHour`, `duration`, `room`, `color`, `descr`, `status`, `organizerIsMe`, `organizer`, `cancelReason`, `rejectReason`, `rejectedBy`)
- **participants** — người tham gia mỗi cuộc họp (`id`, `meeting_id` → khoá ngoại tới `meetings.id`, `name`, `status`)

Quan hệ: một `meeting` có nhiều `participants` (1–N) qua khoá ngoại `meeting_id`
(có `ON DELETE CASCADE`).

## Danh sách API

| Method | Đường dẫn                     | Chức năng                          |
|--------|-------------------------------|------------------------------------|
| POST   | `/api/login`                  | Đăng nhập (kiểm tra tài khoản)     |
| POST   | `/api/reset-password`         | Quên mật khẩu — đặt lại            |
| POST   | `/api/change-password`        | Đổi mật khẩu (kiểm tra mật khẩu cũ)|
| POST   | `/api/profile`                | Lưu hồ sơ nhân viên                |
| GET    | `/api/employees`              | Lấy danh bạ nhân viên              |
| GET    | `/api/meetings`               | Lấy tất cả cuộc họp (kèm người tham gia) |
| POST   | `/api/meetings`               | Tạo cuộc họp mới                   |
| PUT    | `/api/meetings/:id`           | Cập nhật cuộc họp                  |
| PATCH  | `/api/meetings/:id/status`    | Đổi trạng thái (xác nhận/hủy/từ chối) |

## Công nghệ

- **express** — web server + REST API
- **better-sqlite3** — thư viện SQLite (đồng bộ, có sẵn file binary, không cần cài DB server riêng)
