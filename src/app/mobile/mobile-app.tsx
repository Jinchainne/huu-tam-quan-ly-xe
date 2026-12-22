"use client";

import { useMemo, useState } from "react";
import type { FleetData } from "@/lib/fleet-types";
import { signInMobileAdmin } from "./actions";
import { BrandMark } from "../brand-mark";

type Props = {
  data: FleetData;
  isAdmin: boolean;
  adminError: boolean;
};

type Screen = "overview" | "vehicles" | "drivers" | "expenses";

export function MobileApp({ data, isAdmin, adminError }: Props) {
  const [screen, setScreen] = useState<Screen>("overview");
  const [showAdminLogin, setShowAdminLogin] = useState(adminError);
  const [showAssignment, setShowAssignment] = useState(false);
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [query, setQuery] = useState("");

  const activeAssignments = useMemo(
    () => data.assignments.filter((assignment) => assignment.ended_at === null),
    [data.assignments],
  );
  const assignmentByVehicle = useMemo(
    () =>
      new Map(
        activeAssignments.map((assignment) => [assignment.vehicle_id, assignment]),
      ),
    [activeAssignments],
  );
  const activeDrivers = data.drivers.filter((driver) => driver.status === "active");
  const activeVehicles = data.vehicles.filter((vehicle) => vehicle.status === "active");
  const monthlyExpense = data.expenses
    .filter((expense) => expense.expense_date.slice(0, 7) === new Date().toISOString().slice(0, 7))
    .reduce((sum, expense) => sum + expense.amount_vnd, 0);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredVehicles = data.vehicles.filter((vehicle) => {
    const assignment = assignmentByVehicle.get(vehicle.id);
    const matchesQuery =
      !normalizedQuery ||
      vehicle.plate.toLowerCase().includes(normalizedQuery) ||
      (assignment?.driver_name ?? "").toLowerCase().includes(normalizedQuery);
    const statusLabel =
      vehicle.status === "active"
        ? "Đang chạy"
        : vehicle.status === "maintenance"
          ? "Bảo dưỡng"
          : "Sẵn sàng";
    const matchesStatus =
      statusFilter === "Tất cả" || statusLabel === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const title =
    screen === "overview"
      ? "Tổng quan"
      : screen === "vehicles"
        ? "Phương tiện"
        : screen === "drivers"
          ? "Tài xế"
          : "Chi phí";

  return (
    <main className="huutam-mobile-app">
      {showAssignment ? (
        <section className="mobile-screen">
          <header className="mobile-subheader">
            <button aria-label="Quay lại" onClick={() => setShowAssignment(false)}>‹</button>
            <strong>Phân công &amp; lịch trình</strong>
            <span />
          </header>
          <div className="mobile-search">
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm kiếm tài xế, xe..."
            />
          </div>
          <div className="mobile-filter-row" aria-label="Lọc trạng thái">
            {["Tất cả", "Đang chạy", "Sẵn sàng", "Bảo dưỡng"].map((filter) => (
              <button
                className={statusFilter === filter ? "selected" : ""}
                key={filter}
                onClick={() => setStatusFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
          <div className="mobile-vehicle-cards">
            {filteredVehicles.map((vehicle) => {
              const assignment = assignmentByVehicle.get(vehicle.id);
              const status =
                vehicle.status === "maintenance"
                  ? "Bảo dưỡng"
                  : assignment
                    ? "Đang chạy"
                    : "Sẵn sàng";
              return (
                <article className="mobile-vehicle-card" key={vehicle.id}>
                  <div className="mobile-card-top">
                    <strong>{vehicle.plate}</strong>
                    <span className={`vehicle-state state-${status.replace(/\s/g, "-")}`}>{status}</span>
                  </div>
                  <div className="mobile-card-line">♙ <span>{assignment?.driver_name ?? "Chưa phân công"}</span></div>
                  <div className="mobile-card-line">⌖ <span>{vehicle.name || vehicle.vehicle_type || "Chưa cập nhật tuyến đường"}</span></div>
                </article>
              );
            })}
          </div>
          {isAdmin ? (
            <a className="mobile-create-button" href="/manager">TẠO LỆNH ĐIỀU XE</a>
          ) : (
            <button className="mobile-create-button" onClick={() => setShowAdminLogin(true)}>QUẢN TRỊ ĐIỀU XE</button>
          )}
        </section>
      ) : (
        <>
          <header className="mobile-main-header">
            <div className="mobile-header-line">
              <div className="mobile-brand">
                <BrandMark className="mobile-brand-logo" />
                <strong>Hữu Tâm</strong>
              </div>
              <div>
                {isAdmin ? (
                  <a className="mobile-admin-button" href="/manager">Quản trị</a>
                ) : (
                  <button className="mobile-admin-button" onClick={() => setShowAdminLogin(true)}>Quản trị</button>
                )}
                <span className="mobile-bell" aria-label="Thông báo">♧</span>
              </div>
            </div>
            <div className="mobile-greeting"><span>◉</span> Chào anh em tài xế</div>
          </header>

          <div className="mobile-content">
            <section>
              <h1>Tổng quan hoạt động</h1>
              <div className="mobile-date">
                <time>{new Date().toLocaleDateString("vi-VN")}</time>
              </div>
              <div className="mobile-metrics">
                <article><span className="metric-icon">▰</span><div><small>Tổng số xe</small><strong>{data.vehicles.length}</strong><em>phương tiện</em></div></article>
                <article><span className="metric-icon active">●</span><div><small>Đang hoạt động</small><strong>{activeVehicles.length}</strong><em>xe</em></div></article>
                <article><span className="metric-icon">♙</span><div><small>Tài xế sẵn sàng</small><strong>{activeDrivers.length}</strong><em>tài xế</em></div></article>
                <article><span className="metric-icon money">₫</span><div><small>Chi phí tháng</small><strong>{formatMobileMoney(monthlyExpense)}</strong><em>VNĐ</em></div></article>
              </div>
            </section>

            <section className="mobile-shortcuts">
              <h2>Phím tắt</h2>
              <div>
                <button className="shortcut primary" onClick={() => setShowAssignment(true)}><span>▰</span>Phân công xe</button>
                <button className="shortcut" onClick={() => setScreen("expenses")}><span>▦</span>Ghi chi phí</button>
              </div>
            </section>

            <section className="mobile-running">
              <h2>Xe đang hoạt động</h2>
              <div className="mobile-running-list">
                {data.vehicles.filter((vehicle) => activeAssignments.some((item) => item.vehicle_id === vehicle.id)).map((vehicle) => {
                  const assignment = assignmentByVehicle.get(vehicle.id);
                  return (
                    <article key={vehicle.id}>
                      <span className="running-icon">▰</span>
                      <div><strong>{vehicle.plate}</strong><small>{assignment?.driver_name ?? "Chưa phân công"}</small></div>
                      <span className="running-status">Đang hoạt động</span>
                    </article>
                  );
                })}
                {!activeAssignments.length ? <p className="mobile-empty">Chưa có xe đang hoạt động.</p> : null}
              </div>
            </section>

            {screen !== "overview" ? (
              <section className="mobile-secondary-screen">
                <h2>{title}</h2>
                {screen === "vehicles" ? data.vehicles.map((vehicle) => <p className="mobile-row" key={vehicle.id}>{vehicle.plate}</p>) : null}
                {screen === "drivers" ? data.drivers.map((driver) => <p className="mobile-row" key={driver.id}>{driver.name}</p>) : null}
                {screen === "expenses" ? data.expenses.map((expense) => <p className="mobile-row" key={expense.id}>{expense.description || expense.category} — {formatMobileMoney(expense.amount_vnd)} VNĐ</p>) : null}
              </section>
            ) : null}
          </div>

          <nav className="mobile-bottom-nav" aria-label="Điều hướng chính">
            <NavButton active={screen === "overview"} icon="⌂" label="Tổng quan" onClick={() => setScreen("overview")} />
            <NavButton active={screen === "vehicles"} icon="▰" label="Phương tiện" onClick={() => setScreen("vehicles")} />
            <NavButton active={screen === "drivers"} icon="♙" label="Tài xế" onClick={() => setScreen("drivers")} />
            <NavButton active={screen === "expenses"} icon="▦" label="Chi phí" onClick={() => setScreen("expenses")} />
          </nav>
        </>
      )}

      {showAdminLogin ? (
        <div className="mobile-login-overlay" role="dialog" aria-modal="true">
          <form className="mobile-login-card" action={signInMobileAdmin}>
            <button className="mobile-login-close" type="button" onClick={() => setShowAdminLogin(false)} aria-label="Đóng">×</button>
            <strong>Đăng nhập quản trị</strong>
            <p>Chỉ tài khoản quản trị mới truy cập khu chỉnh sửa.</p>
            {adminError ? <span className="mobile-login-error">Mật khẩu không chính xác.</span> : null}
            <input name="password" type="password" required placeholder="Mật khẩu quản trị" />
            <button type="submit">Đăng nhập</button>
          </form>
        </div>
      ) : null}
    </main>
  );
}

function NavButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button className={active ? "active" : ""} onClick={onClick}>
      <span aria-hidden="true">{icon}</span>
      <small>{label}</small>
    </button>
  );
}

function formatMobileMoney(amount: number) {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(0)}K`;
  return String(amount);
}
