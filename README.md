# Hữu Tâm — Quản lý đội xe

Ứng dụng web tiếng Việt dành cho quản lý và tài xế, dùng được trên điện thoại và máy tính. Dữ liệu đăng nhập, phương tiện, phân công và chi phí được lưu trong Supabase; không dùng dữ liệu vận hành giả lập.

## Chức năng hiện có

- Tài khoản nội bộ, phân quyền quản lý/tài xế; không có đăng ký công khai.
- Trang quản lý: xem đội xe, tạo phương tiện và tài khoản tài xế, phân công/thu hồi xe, xem chi phí.
- Trang tài xế: xem xe được giao, lịch sử phân công và ghi nhận chi phí.
- Trang đội xe tại `/`: nhân viên có thể xem không cần tài khoản; khu quản trị đăng nhập riêng tại `/admin`.
- Tài khoản tài xế phải đổi mật khẩu tạm trong lần đăng nhập đầu tiên.
- Row Level Security giới hạn dữ liệu theo vai trò và phân công.
- Migration khởi tạo năm biển số đã được cung cấp. Loại xe, số km, người lái và lịch sử hoạt động để trống cho đến khi có dữ liệu thật.

## Chạy trên máy

Yêu cầu Node.js 20.9 trở lên.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Điền các giá trị Supabase vào `.env.local` trước khi đăng nhập. Các lệnh kiểm tra:

```powershell
npm run lint
npm run typecheck
npm run build
```

## Tạo và cấu hình Supabase

1. Tạo một dự án Supabase riêng và lưu mật khẩu cơ sở dữ liệu tại nơi an toàn.
2. Trong **Authentication → Providers / Sign In**, tắt đăng ký công khai. Chỉ quản lý tạo tài khoản tài xế từ ứng dụng.
3. Trong **SQL Editor**, chạy toàn bộ nội dung migration [`supabase/migrations/20261220150000_huu_tam_fleet.sql`](./supabase/migrations/20261220150000_huu_tam_fleet.sql).
4. Chạy tiếp migration [`supabase/migrations/20261221000000_public_fleet_read.sql`](./supabase/migrations/20261221000000_public_fleet_read.sql). Migration này chỉ mở ba hàm đọc có kiểm soát, không cấp quyền đọc trực tiếp các bảng nghiệp vụ.
5. Trong **Authentication → Users**, tạo tài khoản quản lý đầu tiên với email `quanly@account.huutam.invalid`, đặt mật khẩu mạnh và đánh dấu email đã xác nhận nếu được hỏi.
6. Chạy câu SQL dưới đây, thay `Tên quản lý` bằng tên thật. Bước này chỉ cấp vai trò quản lý cho đúng tài khoản đầu tiên:

   ```sql
   update public.profiles
   set username = 'quanly',
       full_name = 'Tên quản lý',
       role = 'manager',
       is_active = true,
       must_change_password = false
   where id = (
     select id
     from auth.users
     where email = 'quanly@account.huutam.invalid'
   );
   ```

   Xác nhận đúng một dòng được cập nhật và kiểm tra hồ sơ trong `public.profiles`. Nếu tạo tài khoản với email khác, dùng chính email đó trong câu SQL và đăng nhập bằng `username` đã đặt.
7. Lấy Project URL, publishable/anon key và service-role key trong **Project Settings → API**.
8. Đặt `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` và `SUPABASE_SERVICE_ROLE_KEY` trong `.env.local`. Service-role key chỉ dùng phía máy chủ; tuyệt đối không đưa vào mã frontend, chat, GitHub hay biến có tiền tố `NEXT_PUBLIC_`.
9. Đăng nhập tại `/admin` bằng tên `quanly`, thêm tài xế khi đã có thông tin thật và cấp mật khẩu tạm riêng cho từng người.

> **Cảnh báo quyền riêng tư:** `/` là trang công khai. Theo yêu cầu, bất kỳ ai có liên kết đều có thể xem tên tài xế, thông tin xe, lịch sử bàn giao và mọi khoản chi. Không dùng trang này để hiển thị thông tin không được phép công khai; nếu chỉ muốn nhân viên nội bộ xem, cần đặt đăng nhập hoặc giới hạn mạng trước khi triển khai.

Không nhập ODO, loại xe, tên tài xế hoặc giao dịch nếu chưa được xác minh. Năm biển số được seed là `77H25497`, `81H08417`, `81H07551`, `81H05349`, `50H05138`.

## GitHub và Vercel

1. Đẩy repo này lên một GitHub repository **private**.
2. Trên Vercel, chọn **Add New → Project**, import repository và giữ framework Next.js.
3. Thêm đủ ba biến môi trường Supabase trong **Project Settings → Environment Variables** cho Production (và Preview nếu cần).
4. Deploy. Mỗi lần push lên nhánh production đã cấu hình sẽ kích hoạt build/deploy mới.
5. Sau deploy, thêm domain Vercel vào danh sách redirect URLs của Supabase Auth nếu ứng dụng yêu cầu xác nhận hoặc chuyển hướng qua email.

Không commit `.env.local`. Tệp `.env.example` chỉ chứa tên biến và giá trị mẫu, không chứa thông tin xác thực.

## Công nghệ

Next.js, React, TypeScript, Supabase Auth/PostgreSQL/RLS và Vercel.
