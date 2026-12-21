# Hữu Tâm — Quản lý đội xe

Ứng dụng Next.js bằng tiếng Việt để xem thông tin đội xe công khai và quản trị phương tiện, bàn giao, chi phí. Nhân viên xem trang `/` không cần tài khoản; quản trị viên đăng nhập riêng tại `/admin`.

## Chức năng

- Trang công khai hiển thị đội xe, người đang nhận xe, lịch sử bàn giao và chi phí. Bất kỳ ai có liên kết đều xem được các thông tin này.
- Khu vực `/manager` yêu cầu phiên đăng nhập quản trị; cho phép thêm phương tiện, cập nhật tình trạng, phân công/thu hồi xe và ghi chi phí.
- Dữ liệu được lưu trong private Vercel Blob; không dùng Supabase.
- Ban đầu chỉ có năm biển số đã xác nhận. Loại xe, số km, tài xế, lịch sử và chi phí chưa được cung cấp sẽ để trống.

## Chạy trên máy

Yêu cầu Node.js 20.9 trở lên.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Điền `Phanngoctu` bằng mật khẩu quản trị và `BLOB_READ_WRITE_TOKEN` của Blob store vào `.env.local`. Không đưa các giá trị này vào Git hoặc chia sẻ công khai.

```powershell
npm run lint
npm run typecheck
npm run build
```

## Cấu hình Vercel

1. Tạo một **private Blob store** trong Vercel Storage và liên kết với project này.
2. Cấu hình mật khẩu quản trị trong Vercel Environment Variables với tên `Phanngoctu`; chỉ đặt giá trị thật trong Vercel.
3. Với chạy local, dùng `BLOB_READ_WRITE_TOKEN` của store trong `.env.local`. Khi liên kết store với Production, Vercel cấu hình biến Blob cần thiết cho ứng dụng.
4. Deploy ứng dụng. Dữ liệu ban đầu được tạo khi có lần cập nhật đầu tiên; ứng dụng không tự điền tên tài xế, ODO hay chi phí.

Không commit `.env.local`. Tệp `.env.example` chỉ ghi tên biến và giá trị mẫu, không chứa thông tin xác thực.

## Quyền riêng tư

Trang `/` được cố ý để công khai theo yêu cầu: tên tài xế, lịch sử bàn giao và chi phí hiển thị cho mọi người truy cập được URL. Private Blob bảo vệ nơi lưu dữ liệu gốc; nội dung vẫn được ứng dụng trả ra công khai trên trang này. Không lưu thông tin nhạy cảm hoặc không được phép công khai.

## Công nghệ

Next.js, React, TypeScript, Zod, Vercel Blob và Vercel.
