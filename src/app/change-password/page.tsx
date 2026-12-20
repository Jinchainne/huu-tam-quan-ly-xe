import { redirect } from "next/navigation";
import { requireSignedInProfile } from "@/lib/auth";
import { DashboardShell } from "../ui";
import { ChangePasswordForm } from "../change-password-form";

export const instant = false;

export default async function ChangePasswordPage() {
  const { profile } = await requireSignedInProfile();
  if (!profile.must_change_password) {
    redirect(profile.role === "manager" ? "/manager" : "/driver");
  }

  return (
    <DashboardShell profile={profile}>
      <section className="password-page panel">
        <p className="section-eyebrow">BẢO MẬT TÀI KHOẢN</p>
        <h1>Đổi mật khẩu lần đầu</h1>
        <p className="text-muted">
          Vì đây là mật khẩu tạm, vui lòng đổi mật khẩu trước khi sử dụng hệ thống.
        </p>
        <ChangePasswordForm />
      </section>
    </DashboardShell>
  );
}
