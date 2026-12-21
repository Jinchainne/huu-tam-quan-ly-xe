import { connection } from "next/server";
import { getFleetData, isFleetStorageConfigured } from "@/lib/fleet-store";
import type { FleetData } from "@/lib/fleet-types";
import {
  expenseLabels,
  formatDate,
  formatDateTime,
  formatVnd,
  todayInVietnam,
  vehicleStatusLabels,
} from "./ui";
import { BrandMark } from "./brand-mark";
import { RevealSection } from "./reveal-section";

function DashboardPreview({ data }: { data: FleetData | null }) {
  const today = todayInVietnam();
  const monthStart = `${today.slice(0, 7)}-01`;
  const activeAssignments = data?.assignments.filter((item) => item.ended_at === null) ?? [];
  const assignmentByVehicle = new Map(
    activeAssignments.map((assignment) => [assignment.vehicle_id, assignment]),
  );
  const expensesThisMonth = (data?.expenses ?? [])
    .filter((expense) => expense.expense_date >= monthStart && expense.expense_date <= today)
    .sort((left, right) => left.expense_date.localeCompare(right.expense_date))
  const monthlyExpenses = expensesThisMonth.slice(-5);
  const monthTotal = expensesThisMonth.reduce((sum, expense) => sum + expense.amount_vnd, 0);
  const largestExpense = Math.max(1, ...monthlyExpenses.map((expense) => expense.amount_vnd));
  const vehicles = data?.vehicles.slice(0, 6) ?? [];

  return (
    <div className="preview-laptop-stage">
      <div className="preview-laptop-bezel">
        <div className="preview-screen">
          <aside className="preview-sidebar">
            <a className="preview-sidebar-brand" href="#overview">
              <BrandMark className="preview-sidebar-mark" />
              <span><strong>Hữu Tâm</strong><small>QUẢN LÝ ĐỘI XE</small></span>
            </a>
            <nav aria-label="Điều hướng bảng điều hành">
              <a className="is-current" href="#overview"><span aria-hidden="true">⌂</span>Tổng quan</a>
              <a href="#vehicles"><span aria-hidden="true">▰</span>Phương tiện</a>
              <a href="#drivers"><span aria-hidden="true">♙</span>Tài xế</a>
              <a href="#history"><span aria-hidden="true">◷</span>Bàn giao</a>
              <a href="#expenses"><span aria-hidden="true">₫</span>Chi phí</a>
            </nav>
          </aside>

          <div className="preview-main">
            <header className="preview-topbar">
              <div className="preview-mobile-brand">
                <BrandMark className="preview-mobile-mark" />
                <strong>Hữu Tâm</strong>
              </div>
              <span className="preview-topbar-title">Dashboard</span>
              <span className="preview-data-badge"><i aria-hidden="true" />Dữ liệu đội xe</span>
            </header>

            <div className="preview-content">
              <div className="preview-welcome">
                <div>
                  <h2>Tổng quan hoạt động</h2>
                  <p>{formatDate(today)}</p>
                </div>
                <span className="preview-public-label">Thông tin công khai</span>
              </div>

              <div className="preview-mobile-greeting">
                <span>◉</span> Chào mừng bạn đến với đội xe Hữu Tâm
              </div>

              <section className="preview-metrics" aria-label="Tổng quan đội xe">
                <article>
                  <span className="preview-metric-icon" aria-hidden="true">▰</span>
                  <div><small>Tổng số xe</small><strong>{data ? data.vehicles.length : "—"}</strong><em>phương tiện</em></div>
                </article>
                <article>
                  <span className="preview-metric-icon preview-icon-green" aria-hidden="true">●</span>
                  <div><small>Đang hoạt động</small><strong>{data ? data.vehicles.filter((vehicle) => vehicle.status === "active").length : "—"}</strong><em>xe</em></div>
                </article>
                <article>
                  <span className="preview-metric-icon preview-icon-teal" aria-hidden="true">♙</span>
                  <div><small>Tài xế đang làm</small><strong>{data ? data.drivers.filter((driver) => driver.status === "active").length : "—"}</strong><em>tài xế</em></div>
                </article>
                <article>
                  <span className="preview-metric-icon preview-icon-gold" aria-hidden="true">₫</span>
                  <div><small>Chi phí tháng này</small><strong className="preview-cost-value">{data ? formatVnd(monthTotal) : "—"}</strong></div>
                </article>
              </section>

              <nav className="preview-shortcuts" aria-label="Lối tắt">
                <a href="#vehicles"><span aria-hidden="true">▰</span>Phương tiện</a>
                <a href="#history"><span aria-hidden="true">◷</span>Bàn giao</a>
                <a href="#expenses"><span aria-hidden="true">₫</span>Chi phí</a>
              </nav>

              <div className="preview-content-grid">
                <section className="preview-panel preview-assignments">
                  <div className="preview-panel-heading">
                    <h3>Phân công &amp; lịch trình</h3>
                    <a href="#vehicles">Xem đội xe <span aria-hidden="true">↗</span></a>
                  </div>
                  {vehicles.length ? (
                    <>
                      <div className="preview-table-wrap">
                        <table className="preview-table">
                          <thead>
                            <tr><th>Phương tiện</th><th>Tài xế</th><th>Bắt đầu</th><th>Trạng thái</th></tr>
                          </thead>
                          <tbody>
                            {vehicles.map((vehicle) => {
                              const assignment = assignmentByVehicle.get(vehicle.id);
                              return (
                                <tr key={vehicle.id}>
                                  <td><strong>{vehicle.plate}</strong></td>
                                  <td>{assignment?.driver_name ?? "Chưa phân công"}</td>
                                  <td>{assignment ? formatDateTime(assignment.started_at) : "—"}</td>
                                  <td><span className={`status-pill status-${vehicle.status}`}>{vehicleStatusLabels[vehicle.status]}</span></td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div className="preview-mobile-vehicles">
                        {vehicles.map((vehicle) => {
                          const assignment = assignmentByVehicle.get(vehicle.id);
                          return (
                            <a className="preview-mobile-vehicle" href="#vehicles" key={vehicle.id}>
                              <span className="preview-vehicle-icon" aria-hidden="true">▰</span>
                              <span className="preview-vehicle-details">
                                <strong>{vehicle.plate}</strong>
                                <small>{assignment?.driver_name ?? "Chưa phân công"}</small>
                              </span>
                              <span className={`status-pill status-${vehicle.status}`}>{vehicleStatusLabels[vehicle.status]}</span>
                            </a>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <p className="preview-empty">
                      {data ? "Chưa có thông tin phương tiện." : "Dữ liệu đội xe chưa được kết nối."}
                    </p>
                  )}
                </section>

                <div className="preview-side-panels">
                  <section className="preview-panel preview-expenses">
                    <div className="preview-panel-heading">
                      <h3>Chi phí vận hành</h3>
                      <a href="#expenses">Chi tiết <span aria-hidden="true">↗</span></a>
                    </div>
                    <strong className="preview-month-total">{data ? formatVnd(monthTotal) : "—"}</strong>
                    {monthlyExpenses.length ? (
                      <div className="preview-chart" aria-label="Các khoản chi trong tháng">
                        {monthlyExpenses.map((expense) => (
                          <div className="preview-chart-column" key={expense.id}>
                            <span
                              className="preview-chart-bar"
                              style={{
                                height: `${Math.max(expense.amount_vnd === 0 ? 3 : 8, (expense.amount_vnd / largestExpense) * 100)}%`,
                              }}
                              title={`${expense.description || expenseLabels[expense.category]}: ${formatVnd(expense.amount_vnd)}`}
                            />
                            <small>{expense.expense_date.slice(5)}</small>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="preview-chart-empty">
                        {data ? "Chưa ghi nhận chi phí trong tháng này." : "Dữ liệu chi phí chưa được kết nối."}
                      </p>
                    )}
                  </section>

                  <section className="preview-panel preview-map">
                    <div className="preview-panel-heading">
                      <h3>Quy Nhơn</h3>
                      <span className="preview-gps-status"><i aria-hidden="true" />Chưa kết nối GPS</span>
                    </div>
                    <iframe
                      title="Google Maps khu vực Quy Nhơn"
                      src="https://www.google.com/maps?q=Quy+Nhon%2C+Binh+Dinh%2C+Vietnam&z=12&output=embed"
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                    <a
                      className="preview-map-link"
                      href="https://www.google.com/maps/search/?api=1&query=Quy%20Nhon%2C%20Binh%20Dinh%2C%20Vietnam"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Mở Google Maps <span aria-hidden="true">↗</span>
                    </a>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="preview-laptop-base" aria-hidden="true"><span /></div>
    </div>
  );
}

export async function PublicFleetData() {
  await connection();

  if (!isFleetStorageConfigured()) {
    return (
      <>
        <DashboardPreview data={null} />
        <div className="public-rest">
          <section className="public-notice" role="note">
            <span className="notice-mark" aria-hidden="true">i</span>
            <p>
              Trang xem công khai, không cần đăng nhập. Tên tài xế, lịch sử bàn giao
              và chi phí hiển thị cho bất kỳ ai có liên kết.
            </p>
          </section>
          <div className="public-error" role="alert">
            <strong>Chưa kết nối dữ liệu</strong>
            <p>Hãy kết nối Vercel Blob với môi trường Production của dự án.</p>
          </div>
        </div>
      </>
    );
  }

  const { vehicles, drivers, assignments, expenses } = await getFleetData();
  const currentAssignmentByVehicle = new Map(
    assignments
      .filter((assignment) => assignment.ended_at === null)
      .map((assignment) => [assignment.vehicle_id, assignment]),
  );
  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const activeDrivers = drivers.filter((driver) => driver.status === "active");
  const assignedVehicleByDriver = new Map(
    assignments
      .filter((assignment) => assignment.ended_at === null && assignment.driver_id)
      .map((assignment) => [assignment.driver_id, assignment.vehicle_id]),
  );

  const activeCount = vehicles.filter((vehicle) => vehicle.status === "active").length;
  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount_vnd, 0);

  return (
    <>
      <DashboardPreview data={{ vehicles, drivers, assignments, expenses }} />
      <div className="public-rest">
        <section className="public-notice" role="note">
          <span className="notice-mark" aria-hidden="true">i</span>
          <p>
            Trang xem công khai, không cần đăng nhập. Theo yêu cầu, thông tin tài xế,
            lịch sử bàn giao và các khoản chi hiển thị cho bất kỳ ai truy cập được liên kết này.
          </p>
        </section>

        <RevealSection className="public-metrics" aria-label="Tổng quan đội xe">
            <article className="public-metric">
              <span>TỔNG PHƯƠNG TIỆN</span>
              <strong>{vehicles.length.toString().padStart(2, "0")}</strong>
              <small>Trong danh sách đội xe</small>
            </article>
            <article className="public-metric">
              <span>ĐANG HOẠT ĐỘNG</span>
              <strong>{activeCount.toString().padStart(2, "0")}</strong>
              <small>Theo trạng thái đã cập nhật</small>
            </article>
            <article className="public-metric">
              <span>TÀI XẾ ĐANG LÀM</span>
              <strong>{activeDrivers.length.toString().padStart(2, "0")}</strong>
              <small>Trong danh sách tài xế</small>
            </article>
            <article className="public-metric public-metric-highlight">
              <span>CHI PHÍ ĐÃ GHI NHẬN</span>
              <strong>{formatVnd(totalExpenses)}</strong>
              <small>Tổng các khoản trong hệ thống</small>
            </article>
        </RevealSection>

          <RevealSection className="public-section" id="vehicles">
            <div className="public-section-heading">
              <div>
                <p className="section-eyebrow">01 / PHƯƠNG TIỆN</p>
                <h2>Đội xe của chúng tôi</h2>
              </div>
              <span className="panel-count">{vehicles.length} phương tiện</span>
            </div>
            {vehicles.length ? (
              <div className="public-vehicle-grid">
                {vehicles.map((vehicle) => (
                  <article className="public-vehicle-card" key={vehicle.plate}>
                    <div className="public-vehicle-card-top">
                      <span className="public-vehicle-symbol" aria-hidden="true">↗</span>
                      <span className={`status-pill status-${vehicle.status}`}>
                        {vehicleStatusLabels[vehicle.status]}
                      </span>
                    </div>
                    <p className="vehicle-subtitle">
                      {vehicle.name || vehicle.vehicle_type || "Phương tiện Hữu Tâm"}
                    </p>
                    <strong className="public-plate">{vehicle.plate}</strong>
                    <div className="public-vehicle-details">
                      <div>
                        <span>NGƯỜI ĐƯỢC GIAO</span>
                        <strong>
                          {currentAssignmentByVehicle.get(vehicle.id)?.driver_name ?? "Chưa phân công"}
                        </strong>
                      </div>
                      <div>
                        <span>ODO HIỆN TẠI</span>
                        <strong>
                          {vehicle.odometer_km === null
                            ? "Chưa cập nhật"
                            : `${new Intl.NumberFormat("vi-VN").format(vehicle.odometer_km)} km`}
                        </strong>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="public-empty">Chưa có thông tin phương tiện.</div>
            )}
          </RevealSection>

          <RevealSection className="public-section public-driver-section" id="drivers">
            <div className="public-section-heading">
              <div>
                <p className="section-eyebrow">02 / TÀI XẾ</p>
                <h2>Đội ngũ tài xế</h2>
              </div>
              <span className="panel-count">{activeDrivers.length} người</span>
            </div>
            {activeDrivers.length ? (
              <div className="public-driver-grid">
                {activeDrivers.map((driver) => {
                  const vehicleId = assignedVehicleByDriver.get(driver.id);
                  return (
                    <article className="public-driver-card" key={driver.id}>
                      <span className="driver-initial" aria-hidden="true">
                        {driver.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <strong>{driver.name}</strong>
                        <small>
                          {vehicleId
                            ? `Đang nhận xe ${vehicleById.get(vehicleId)?.plate ?? ""}`
                            : "Chưa được phân công xe"}
                        </small>
                      </div>
                      <span className="driver-status-dot" aria-label="Đang làm việc" />
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="public-empty">Chưa có thông tin tài xế được cập nhật.</div>
            )}
          </RevealSection>

          <RevealSection className="public-data-grid">
            <div className="public-section" id="history">
              <div className="public-section-heading">
                <div>
                  <p className="section-eyebrow">03 / LỊCH SỬ</p>
                  <h2>Bàn giao phương tiện</h2>
                </div>
                <span className="panel-count">{assignments.length} lượt</span>
              </div>
              {assignments.length ? (
                <div className="table-scroll public-table-scroll">
                  <table className="data-table public-table">
                    <thead>
                      <tr><th>Phương tiện</th><th>Tài xế</th><th>Bắt đầu</th><th>Kết thúc</th><th>Ghi chú</th></tr>
                    </thead>
                    <tbody>
                      {assignments.map((assignment, index) => (
                        <tr key={assignment.id || `${assignment.vehicle_id}-${assignment.started_at}-${index}`}>
                          <td className="plate-number">
                            {vehicleById.get(assignment.vehicle_id)?.plate ?? "Không khả dụng"}
                          </td>
                          <td>{assignment.driver_name}</td>
                          <td>{formatDateTime(assignment.started_at)}</td>
                          <td>{assignment.ended_at ? formatDateTime(assignment.ended_at) : "Đang giữ xe"}</td>
                          <td>{assignment.note || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="public-empty">Chưa có lịch sử bàn giao.</div>
              )}
            </div>

            <div className="public-section" id="expenses">
              <div className="public-section-heading">
                <div>
                  <p className="section-eyebrow">04 / CHI PHÍ</p>
                  <h2>Chi phí vận hành</h2>
                </div>
                <span className="panel-count">{expenses.length} khoản</span>
              </div>
              {expenses.length ? (
                <div className="public-expense-list">
                  {expenses.map((expense, index) => (
                    <article
                      className="public-expense-row"
                      key={expense.id || `${expense.vehicle_id}-${expense.expense_date}-${index}`}
                    >
                      <div className="expense-date-mark">{formatDate(expense.expense_date).slice(0, 2)}</div>
                      <div className="public-expense-copy">
                        <strong>{expense.description || expenseLabels[expense.category]}</strong>
                        <small>
                          {vehicleById.get(expense.vehicle_id)?.plate ?? "Không khả dụng"} · {expenseLabels[expense.category]} · {expense.created_by_name}
                        </small>
                      </div>
                      <strong className="expense-amount">{formatVnd(expense.amount_vnd)}</strong>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="public-empty">Chưa có chi phí được ghi nhận.</div>
              )}
            </div>
        </RevealSection>
      </div>
    </>
  );
}
