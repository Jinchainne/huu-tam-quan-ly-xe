import { connection } from "next/server";
import { getFleetData, isFleetStorageConfigured } from "@/lib/fleet-store";
import {
  expenseLabels,
  formatDate,
  formatDateTime,
  formatVnd,
  vehicleStatusLabels,
} from "./ui";
import { RevealSection } from "./reveal-section";

export async function PublicFleetData() {
  await connection();

  if (!isFleetStorageConfigured()) {
    return (
      <>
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
    </>
  );
}
