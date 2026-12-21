import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import type { AppRole } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

const messages: Record<string, string> = {
  inactive: "Tài khoản đang bị khóa. Vui lòng liên hệ quản lý.",
};

export async function PortalLoginPage({
  expectedRole,
  eyebrow,
  title,
  description,
  searchParams,
}: {
  expectedRole?: AppRole;
  eyebrow: string;
  title: string;
  description: string;
  searchParams: Promise<{ status?: string }>;
}) {
  const env = getSupabasePublicEnv();
  if (env) {
    const current = await getCurrentProfile();
    if (current?.profile.is_active) {
      if (current.profile.must_change_password) redirect("/change-password");
      redirect(current.profile.role === "manager" ? "/manager" : "/driver");
    }
  }

  const params = await searchParams;

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand-panel">
          <div className="brand-mark" aria-hidden="true">HT</div>
          <p className="brand-overline">HỆ THỐNG QUẢN LÝ XE</p>
          <h1>Hữu Tâm</h1>
          <p className="brand-description">
            Quản lý phương tiện, phân công tài xế và theo dõi chi phí vận hành
            trên một hệ thống.
          </p>
          <div className="brand-rule" />
          <p className="brand-caption">Dành cho đội ngũ quản lý và tài xế</p>
        </div>

        <div className="login-content">
          <p className="section-eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="text-muted">{description}</p>
          {messages[params.status ?? ""] ? (
            <p className="form-error" role="alert">
              {messages[params.status ?? ""]}
            </p>
          ) : null}
          {env ? (
            <LoginForm expectedRole={expectedRole} />
          ) : (
            <div className="setup-notice" role="status">
              <strong>Chưa kết nối dữ liệu</strong>
              <p>
                Cấu hình dự án Supabase và các biến môi trường để bật đăng nhập.
                Hướng dẫn nằm trong README.
              </p>
            </div>
          )}
          <p className="login-footnote">
            Quyền xem và thao tác được phân tách theo vai trò.
          </p>
        </div>
      </section>
    </main>
  );
}
