# Hữu Tâm — Quản lý đội xe

Ứng dụng Next.js bằng tiếng Việt để xem thông tin đội xe công khai và quản trị phương tiện, bàn giao, chi phí. Nhân viên xem trang `/` không cần tài khoản; quản trị viên đăng nhập riêng tại `/admin`.

## Chức năng

- Trang công khai hiển thị đội xe, người đang nhận xe, lịch sử bàn giao và chi phí. Bất kỳ ai có liên kết đều xem được các thông tin này.
- Khu vực `/manager` yêu cầu phiên đăng nhập quản trị; cho phép thêm phương tiện và tài xế, cập nhật hồ sơ, bàn giao/thu hồi xe, ghi chi phí.
- Khi tài xế nghỉ, quản trị viên có thể chuyển trạng thái sang “Đã nghỉ”; các lượt bàn giao hiện tại được kết thúc và vẫn lưu trong lịch sử.
- Dữ liệu được lưu trong private Vercel Blob; không dùng Supabase.
- Giao diện có chuyển động nhẹ khi mở/cuộn và hiệu ứng tương tác; tôn trọng cài đặt giảm chuyển động của thiết bị.
- Bản đồ Google hiển thị khu vực Quy Nhơn; vị trí xe trực tiếp sẽ được tích hợp sau khi có thiết bị GPS.
- Có thể cài website lên màn hình chính Android hoặc iPhone/iPad như một ứng dụng web; cần kết nối internet để tải dữ liệu.
- Ban đầu chỉ có năm biển số đã xác nhận. Loại xe, số km, tài xế, lịch sử và chi phí chưa được cung cấp sẽ để trống.

## Chạy trên máy

Yêu cầu Node.js 22 trở lên.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Điền `Phanngoctu` bằng mật khẩu quản trị và `BLOB_READ_WRITE_TOKEN` của Blob store vào `.env.local`. Để nhúng bản đồ, thêm `GOOGLE_MAPS_EMBED_API_KEY` từ Google Cloud.

Không commit mật khẩu quản trị hoặc Blob token. Maps Embed API key được gửi tới trình duyệt để tải bản đồ; hãy giới hạn key theo domain website và chỉ bật Maps Embed API.

```powershell
npm run lint
npm run typecheck
npm run build
```

## Cấu hình Vercel

1. Tạo một **private Blob store** trong Vercel Storage và liên kết với project này.
2. Cấu hình mật khẩu quản trị trong Vercel Environment Variables với tên `Phanngoctu`; chỉ đặt giá trị thật trong Vercel.
3. Với chạy local, dùng `BLOB_READ_WRITE_TOKEN` của store trong `.env.local`. Khi liên kết store với Production, Vercel cấu hình biến Blob cần thiết cho ứng dụng.
4. Trong [Google Cloud](https://developers.google.com/maps/documentation/embed/cloud-setup), bật **Maps Embed API**, tạo API key, giới hạn key theo HTTP referrer `https://nhaxehuutam.vercel.app/*` và chỉ cho phép API này. Đặt biến `GOOGLE_MAPS_EMBED_API_KEY` trong Vercel.
5. Deploy lại ứng dụng. Dữ liệu ban đầu được tạo khi có lần cập nhật đầu tiên; ứng dụng không tự điền tên tài xế, ODO hay chi phí.

Không commit `.env.local`. Tệp `.env.example` chỉ ghi tên biến và giá trị mẫu, không chứa thông tin xác thực.

## Cài trên điện thoại

- **Android:** mở website bằng Chrome, chạm **Cài ứng dụng** (hoặc chọn **Cài đặt ứng dụng** trong menu trình duyệt).
- **iPhone/iPad:** mở website bằng Safari, chạm **Chia sẻ → Thêm vào màn hình chính → Thêm**.

Đây là PWA chạy qua website HTTPS, không cần đưa lên Google Play hoặc App Store.

## Quyền riêng tư

Trang `/` được cố ý để công khai theo yêu cầu: tên tài xế, lịch sử bàn giao và chi phí hiển thị cho mọi người truy cập được URL. Private Blob bảo vệ nơi lưu dữ liệu gốc; nội dung vẫn được ứng dụng trả ra công khai trên trang này. Không lưu thông tin nhạy cảm hoặc không được phép công khai.

## Công nghệ

Next.js, React, TypeScript, Zod, Vercel Blob và Vercel.
