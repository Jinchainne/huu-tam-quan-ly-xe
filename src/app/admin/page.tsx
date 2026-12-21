import { PortalLoginPage } from "../portal-login";

export const instant = false;

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <PortalLoginPage
      expectedRole="manager"
      eyebrow="KHU VỰC QUẢN TRỊ"
      title="Đăng nhập quản trị"
      description="Chỉ dành cho tài khoản quản lý được cấp quyền."
      searchParams={searchParams}
    />
  );
}
