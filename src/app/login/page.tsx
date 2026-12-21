import { PortalLoginPage } from "../portal-login";

export const instant = false;

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <PortalLoginPage
      eyebrow="TÀI KHOẢN NỘI BỘ"
      title="Đăng nhập"
      description="Dùng tài khoản được quản lý cấp để ghi nhận và cập nhật dữ liệu."
      searchParams={searchParams}
    />
  );
}
