import { redirect } from "next/navigation";
import { hasAdminSession, isAdminPasswordConfigured } from "@/lib/admin-session";
import { isFleetStorageConfigured } from "@/lib/fleet-store";
import { AdminLoginForm } from "./admin-login-form";

export async function PortalLoginPage() {
  if (await hasAdminSession()) redirect("/manager");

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
          <p className="section-eyebrow">KHU VỰC QUẢN TRỊ</p>
          <h2>Đăng nhập quản trị</h2>
          <p className="text-muted">
            Nhập mật khẩu quản trị đã cấu hình trong Vercel.
          </p>
          {!isAdminPasswordConfigured() ? (
            <div className="setup-notice" role="status">
              <strong>Chưa cấu hình mật khẩu quản trị</strong>
              <p>
                Thêm biến môi trường Phanngoctu trong cài đặt Vercel rồi triển khai lại.
              </p>
            </div>
          ) : !isFleetStorageConfigured() ? (
            <div className="setup-notice" role="status">
              <strong>Chưa kết nối dữ liệu</strong>
              <p>Kết nối private Vercel Blob store với dự án trước khi đăng nhập.</p>
            </div>
          ) : (
            <AdminLoginForm />
          )}
          <p className="login-footnote">
            Dữ liệu đội xe được lưu riêng trên Vercel Blob.
          </p>
        </div>
      </section>
    </main>
  );
}
