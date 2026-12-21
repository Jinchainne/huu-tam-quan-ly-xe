# Hữu Tâm — Quản lý đội xe

Ứng dụng Next.js bằng tiếng Việt để xem thông tin đội xe công khai và quản trị phương tiện, bàn giao, chi phí. Nhân viên xem trang `/` không cần tài khoản; quản trị viên đăng nhập riêng tại `/admin`.

## Chức năng

- Trang công khai hiển thị đội xe, người đang nhận xe, lịch sử bàn giao và chi phí. Bất kỳ ai có liên kết đều xem được các thông tin này.
- Khu vực `/manager` yêu cầu phiên đăng nhập quản trị; cho phép thêm phương tiện và tài xế, cập nhật hồ sơ, bàn giao/thu hồi xe, ghi chi phí.
- Khi tài xế nghỉ, quản trị viên có thể chuyển trạng thái sang “Đã nghỉ”; các lượt bàn giao hiện tại được kết thúc và vẫn lưu trong lịch sử.
- Dữ liệu được lưu trong private Vercel Blob; không dùng Supabase.
- Giao diện có chuyển động nhẹ khi mở/cuộn và hiệu ứng tương tác; tôn trọng cài đặt giảm chuyển động của thiết bị.
- Trang chính được tối ưu như bảng điều hành trên desktop và giao diện app trên điện thoại; cả hai hiển thị cùng dữ liệu Vercel Blob.
- Bản đồ Google miễn phí hiển thị khu vực Quy Nhơn; vị trí xe trực tiếp sẽ được tích hợp sau khi có thiết bị GPS.
- Có thể cài website lên màn hình chính Android hoặc iPhone/iPad như một PWA; dữ liệu đồng bộ với web qua cùng website và cần kết nối internet. iPhone cài qua Safari, không dùng APK.
- Ban đầu chỉ có năm biển số đã xác nhận. Loại xe, số km, tài xế, lịch sử và chi phí chưa được cung cấp sẽ để trống.

## Chạy trên máy

Yêu cầu Node.js 22 trở lên.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Điền `Phanngoctu` bằng mật khẩu quản trị và `BLOB_READ_WRITE_TOKEN` của Blob store vào `.env.local`. Bản đồ dùng iframe Google Maps miễn phí, không cần API key.

Không commit mật khẩu quản trị hoặc Blob token.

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

## Cài trên điện thoại

- **Android (APK):** cài file APK đã build; ứng dụng mở website production nên cần Internet và dùng chung dữ liệu với web. Để tự build từ thư mục dự án:

  ```powershell
  cd android
  .\gradlew.bat assembleDebug
  ```

  APK được tạo tại `android/app/build/outputs/apk/debug/app-debug.apk`.
- **iPhone/iPad:** mở website bằng Safari, chạm **Chia sẻ → Thêm vào màn hình chính → Thêm**.

APK chỉ cài được trên Android. Trên iPhone/iPad, cài PWA qua Safari như trên; không cần đưa ứng dụng lên Google Play hoặc App Store.

## Quyền riêng tư

Trang `/` được cố ý để công khai theo yêu cầu: tên tài xế, lịch sử bàn giao và chi phí hiển thị cho mọi người truy cập được URL. Private Blob bảo vệ nơi lưu dữ liệu gốc; nội dung vẫn được ứng dụng trả ra công khai trên trang này. Không lưu thông tin nhạy cảm hoặc không được phép công khai.

## Công nghệ

Next.js, React, TypeScript, Zod, Vercel Blob và Vercel.
