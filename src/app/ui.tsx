import Link from "next/link";
import { signOutAction } from "./actions";
import type { AppRole, Profile } from "@/lib/supabase/database.types";
import type { ReactNode } from "react";

const roleLabels: Record<AppRole, string> = {
  manager: "Quản lý",
  driver: "Tài xế",
};

export function DashboardShell({
  profile,
  children,
}: {
  profile: Profile;
  children: ReactNode;
}) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="topbar-brand" href={profile.role === "manager" ? "/manager" : "/driver"}>
          <span className="brand-mark brand-mark-small" aria-hidden="true">HT</span>
          <span>
            <strong>Hữu Tâm</strong>
            <small>QUẢN LÝ ĐỘI XE</small>
          </span>
        </Link>
        <Link className="shell-public-link" href="/">
          Trang xem đội xe <span aria-hidden="true">↗</span>
        </Link>
        <div className="topbar-actions">
          <div className="user-chip">
            <span className="user-avatar" aria-hidden="true">
              {profile.full_name.trim().charAt(0).toUpperCase()}
            </span>
            <span className="user-copy">
              <strong>{profile.full_name}</strong>
              <small>{roleLabels[profile.role]}</small>
            </span>
          </div>
          <form action={signOutAction}>
            <button className="button button-quiet button-small">Đăng xuất</button>
          </form>
        </div>
      </header>
      <main className="workspace">{children}</main>
      <footer className="app-footer">
        <span>Hữu Tâm</span>
        <span>Hệ thống quản lý phương tiện nội bộ</span>
      </footer>
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  aside,
}: {
  eyebrow: string;
  title: string;
  description: string;
  aside?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <p className="section-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="text-muted">{description}</p>
      </div>
      {aside}
    </div>
  );
}

export function Notice({ message }: { message?: string }) {
  if (!message) return null;
  const errors = new Set([
    "invalid-vehicle",
    "duplicate-plate",
    "save-failed",
    "invalid-assignment",
    "assignment-failed",
    "invalid-driver",
    "account-create-failed",
    "account-cleanup-failed",
    "invalid-expense",
    "expense-failed",
  ]);
  const labels: Record<string, string> = {
    "invalid-vehicle": "Thông tin xe chưa hợp lệ. Vui lòng kiểm tra lại.",
    "duplicate-plate": "Biển số này đã có trong danh sách.",
    "save-failed": "Không thể lưu xe. Vui lòng thử lại.",
    "vehicle-saved": "Đã thêm xe vào danh sách.",
    "invalid-assignment": "Thông tin phân công chưa hợp lệ.",
    "assignment-failed": "Không thể cập nhật phân công. Vui lòng thử lại.",
    "assignment-saved": "Đã cập nhật phân công xe.",
    "invalid-driver": "Thông tin tài xế chưa hợp lệ.",
    "account-create-failed": "Không thể tạo tài khoản. Hãy thử tên đăng nhập khác.",
    "account-cleanup-failed": "Chưa thể hoàn tất tạo tài khoản. Cần kiểm tra trong Supabase.",
    "driver-saved": "Đã tạo tài khoản tài xế. Hãy cấp mật khẩu tạm riêng cho tài xế.",
    "invalid-expense": "Thông tin chi phí chưa hợp lệ.",
    "expense-failed": "Không thể lưu chi phí. Vui lòng thử lại.",
    "expense-saved": "Đã ghi nhận chi phí.",
  };
  const text = labels[message];
  if (!text) return null;
  return (
    <div className={errors.has(message) ? "notice notice-error" : "notice notice-success"} role="status">
      {text}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state-mark" aria-hidden="true">—</span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export function formatVnd(amount: number) {
  return `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(
    new Date(`${value.slice(0, 10)}T12:00:00`),
  );
}

export function todayInVietnam() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export const expenseLabels = {
  fuel: "Nhiên liệu",
  charge: "Sạc điện",
  battery_rental: "Thuê pin",
  maintenance: "Bảo dưỡng",
  parts: "Phụ tùng",
  insurance: "Bảo hiểm",
  inspection: "Đăng kiểm",
  road_fee: "Phí đường bộ",
  other: "Khác",
} as const;

export const vehicleStatusLabels = {
  unknown: "Chưa cập nhật",
  active: "Đang hoạt động",
  maintenance: "Đang bảo dưỡng",
  inactive: "Ngừng hoạt động",
} as const;
