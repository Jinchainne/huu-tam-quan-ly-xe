"use client";

import { useEffect, useMemo, useState } from "react";
import type { FleetData } from "@/lib/fleet-types";
import { signInMobileAdmin } from "./actions";
import { BrandMark } from "../brand-mark";

type Props = {
  data: FleetData;
  isAdmin: boolean;
  adminError: boolean;
};

type Screen = "overview" | "vehicles" | "drivers" | "expenses";

type GpsPosition = {
  device_id: string;
  latitude: number;
  longitude: number;
  timestamp: string;
};

const referencePlateIds = ["77H25497", "81H08417", "81H07551", "81H05349", "50H05138"];

function formatPlate(plate: string) {
  const normalized = plate.replace(/[\s.-]/g, "").toUpperCase();
  if (/^\d{2}[A-Z]\d{5}$/.test(normalized)) {
    return `${normalized.slice(0, 3)}-${normalized.slice(3, 6)}.${normalized.slice(6)}`;
  }
  return plate;
}

export function MobileApp({ data, isAdmin, adminError }: Props) {
  const [screen, setScreen] = useState<Screen>("overview");
  const [showAdminLogin, setShowAdminLogin] = useState(adminError);
  const [showAssignment, setShowAssignment] = useState(false);
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [query, setQuery] = useState("");
  const [gpsPositions, setGpsPositions] = useState<GpsPosition[]>([]);

  useEffect(() => {
    let active = true;
    const loadPositions = async () => {
      try {
        const response = await fetch("/api/gps/positions", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json() as { positions?: GpsPosition[] };
        if (active) setGpsPositions(payload.positions ?? []);
      } catch {
      }
    };
    void loadPositions();
    const timer = window.setInterval(loadPositions, 15_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const activeAssignments = useMemo(
    () => data.assignments.filter((assignment) => assignment.ended_at === null),
    [data.assignments],
  );
  const assignmentByVehicle = useMemo(
    () => new Map(activeAssignments.map((assignment) => [assignment.vehicle_id, assignment])),
    [activeAssignments],
  );
  const vehiclesByPlate = useMemo(
    () => new Map(data.vehicles.map((vehicle) => [vehicle.plate.replace(/[\s.-]/g, "").toUpperCase(), vehicle])),
    [data.vehicles],
  );
  const referenceVehicles = referencePlateIds.map(
    (plate) =>
      vehiclesByPlate.get(plate) ?? {
        id: plate,
        plate,
        name: null,
        vehicle_type: null,
        status: "unknown" as const,
        odometer_km: null,
        image_url: null,
        traccar_unique_id: null,
      },
  );

  const activeDrivers = data.drivers.filter((driver) => driver.status === "active");
  const activeVehicles = data.vehicles.filter((vehicle) => vehicle.status === "active");
  const monthlyExpense = data.expenses
    .filter((expense) => expense.expense_date.slice(0, 7) === new Date().toISOString().slice(0, 7))
    .reduce((sum, expense) => sum + expense.amount_vnd, 0);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredVehicles = referenceVehicles.filter((vehicle) => {
    const assignment = assignmentByVehicle.get(vehicle.id);
    const driverName = assignment?.driver_name ?? "";
    const matchesQuery =
      !normalizedQuery ||
      formatPlate(vehicle.plate).toLowerCase().includes(normalizedQuery) ||
      vehicle.plate.toLowerCase().includes(normalizedQuery) ||
      driverName.toLowerCase().includes(normalizedQuery);
    const status =
      vehicle.status === "maintenance"
        ? "Bảo dưỡng"
        : assignment
          ? "Đang chạy"
          : "Sẵn sàng";
    return matchesQuery && (statusFilter === "Tất cả" || status === statusFilter);
  });

  return (
    <main className="huutam-mobile-app">
      {showAssignment ? (
        <section className="mobile-screen assignment-screen">
          <header className="mobile-subheader">
            <button aria-label="Quay lại" onClick={() => setShowAssignment(false)}>‹</button>
            <strong>Phân công &amp; Lịch trình</strong>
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
              const livePosition = gpsPositions.find(
                (position) => position.device_id === vehicle.traccar_unique_id,
              );
              const status =
                vehicle.status === "maintenance"
                  ? "Bảo dưỡng"
                  : assignment
                    ? "Đang chạy"
                    : "Sẵn sàng";
              return (
                <article className="mobile-vehicle-card" key={vehicle.id}>
                  <div className="mobile-card-top">
                    <strong>{formatPlate(vehicle.plate)}</strong>
                    <span className={`vehicle-state state-${status.replace(/\s/g, "-")}`}>{status}</span>
                  </div>
                  <div className="mobile-card-line"><span aria-hidden="true">♙</span><span>{assignment?.driver_name || "Chưa cập nhật tài xế"}</span></div>
                  <div className="mobile-card-line"><span aria-hidden="true">⌖</span><span>{assignment?.note || "Chưa có công việc"}</span></div>
                  <div className="mobile-route-line">
                    <span>{assignment?.route_origin || "Chưa có điểm xuất phát"}</span>
                    <b aria-hidden="true">→</b>
                    <span>{assignment?.route_destination || "Chưa có điểm đến"}</span>
                  </div>
                  {assignment?.route_origin && assignment.route_destination ? (
                    <a
                      className="mobile-map-link"
                      href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(assignment.route_origin)}&destination=${encodeURIComponent(assignment.route_destination)}&travelmode=driving`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Xem tuyến trên Google Maps
                    </a>
                  ) : null}
                  {livePosition ? (
                    <a
                      className="mobile-map-link"
                      href={`https://www.google.com/maps?q=${livePosition.latitude},${livePosition.longitude}&z=16`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Vị trí hiện tại trên Google Maps
                    </a>
                  ) : (
                    <span className="mobile-map-status">Chưa nhận được vị trí GPS</span>
                  )}
                </article>
              );
            })}
          </div>
          {isAdmin ? (
            <a className="mobile-create-button" href="/manager">+ Tạo lệnh điều xe</a>
          ) : (
            <button className="mobile-create-button" onClick={() => setShowAdminLogin(true)}>+ Tạo lệnh điều xe</button>
          )}
          <nav className="mobile-bottom-nav" aria-label="Điều hướng chính">
            <NavButton active={false} icon="⌂" label="Tổng quan" onClick={() => setShowAssignment(false)} />
            <NavButton active icon="▰" label="Phương tiện" onClick={() => undefined} />
            <NavButton active={false} icon="♙" label="Tài xế" onClick={() => setShowAssignment(false)} />
            <NavButton active={false} icon="▦" label="Chi phí" onClick={() => setShowAssignment(false)} />
          </nav>
        </section>
      ) : (
        <>
          <header className="mobile-main-header">
            <div className="mobile-header-line">
              <div className="mobile-brand">
                <BrandMark className="mobile-brand-logo" />
                <strong>Hữu Tâm</strong>
              </div>
              <div className="mobile-header-actions">
                {isAdmin ? (
                  <a className="mobile-admin-button" href="/manager">Quản trị</a>
                ) : (
                  <button className="mobile-admin-button" type="button" onClick={() => setShowAdminLogin(true)}>
                    Quản trị
                  </button>
                )}
                <span className="mobile-bell" aria-label="Thông báo">♢</span>
              </div>
            </div>
            <div className="mobile-greeting"><span>♙</span> Xin chào anh em tài xế</div>
            <p className="mobile-brand-message">
              Hữu Tâm chân thành cảm ơn quý khách hàng đã tin tưởng. Uy tín – Tận tâm –
              Chu đáo – luôn đồng hành an toàn cùng quý khách.
            </p>
          </header>

          <div className="mobile-content">
            <section>
              <h1>Tổng quan hoạt động</h1>
              <time className="mobile-date">{new Date().toLocaleDateString("vi-VN")}</time>
              <div className="mobile-metrics">
                <article><span className="metric-icon">▰</span><div><small>Tổng số xe</small><strong>5</strong><em>phương tiện</em></div></article>
                <article><span className="metric-icon active">●</span><div><small>Đang hoạt động</small><strong>{activeVehicles.length ? activeVehicles.length : "—"}</strong>{activeVehicles.length ? <em>xe</em> : null}</div></article>
                <article><span className="metric-icon">♙</span><div><small>Tài xế sẵn sàng</small><strong>{activeDrivers.length ? activeDrivers.length : "—"}</strong>{activeDrivers.length ? <em>tài xế</em> : null}</div></article>
                <article><span className="metric-icon money">₫</span><div><small>Chi phí tháng</small><strong>{monthlyExpense ? formatMobileMoney(monthlyExpense) : "—"}</strong>{monthlyExpense ? <em>VNĐ</em> : null}</div></article>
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
                {referenceVehicles
                  .filter((vehicle) => activeAssignments.some((assignment) => assignment.vehicle_id === vehicle.id))
                  .map((vehicle) => {
                    const assignment = assignmentByVehicle.get(vehicle.id);
                    return (
                      <article key={vehicle.id}>
                        <span className="running-icon">▰</span>
                        <div>
                          <strong>{formatPlate(vehicle.plate)}</strong>
                          <small>{assignment?.driver_name || "Chưa cập nhật tài xế"}</small>
                          <small>{assignment?.note || "Chưa có công việc"}</small>
                        </div>
                        <span className="running-status">Đang hoạt động</span>
                      </article>
                    );
                  })}
                {!activeAssignments.length ? <p className="mobile-empty">Chưa có xe đang hoạt động.</p> : null}
              </div>
            </section>

            {screen !== "overview" ? (
              <section className="mobile-secondary-screen">
                <h2>{screen === "vehicles" ? "Phương tiện" : screen === "drivers" ? "Tài xế" : "Chi phí"}</h2>
                {screen === "vehicles" ? referenceVehicles.map((vehicle) => <p className="mobile-row" key={vehicle.id}>{formatPlate(vehicle.plate)}</p>) : null}
                {screen === "drivers" ? (data.drivers.length ? data.drivers.map((driver) => <p className="mobile-row" key={driver.id}>{driver.name}</p>) : <p className="mobile-row">Chưa cập nhật tài xế</p>) : null}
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

function NavButton({ active, icon, label, onClick }: { active: boolean; icon: string; label: string; onClick: () => void }) {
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
