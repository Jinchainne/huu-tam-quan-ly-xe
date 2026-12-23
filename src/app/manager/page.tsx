import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { getFleetData } from "@/lib/fleet-store";
import { RevealSection } from "../reveal-section";
import {
  assignVehicleAction,
  createDriverAction,
  createExpenseAction,
  createRevenueAction,
  createVehicleAction,
  deleteAssignmentAction,
  deleteDriverAction,
  deleteExpenseAction,
  deleteRevenueAction,
  deleteVehicleAction,
  removeDriverImageAction,
  removeVehicleImageAction,
  uploadDriverImageAction,
  uploadVehicleImageAction,
  updateExpenseAction,
  updateVehicleAction,
  updateDriverAction,
} from "../actions";
import {
  DashboardShell,
  EmptyState,
  Notice,
  PageHeading,
  expenseLabels,
  formatDate,
  formatDateTime,
  formatVnd,
  todayInVietnam,
  vehicleStatusLabels,
} from "../ui";

export const instant = false;

const expenseCategories = Object.entries(expenseLabels);
const statuses = Object.entries(vehicleStatusLabels);

async function ManagerDashboard({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const data = await getFleetData();
  const today = todayInVietnam();
  const monthStart = `${today.slice(0, 7)}-01`;
  const activeAssignments = data.assignments.filter((item) => item.ended_at === null);
  const activeDriverByVehicle = new Map(
    activeAssignments.map((assignment) => [assignment.vehicle_id, assignment]),
  );
  const vehicleById = new Map(data.vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const activeDriverCount = data.drivers.filter((driver) => driver.status === "active").length;
  const driverById = new Map(data.drivers.map((driver) => [driver.id, driver]));
  const activeDriverIds = new Set(
    activeAssignments.map((assignment) => assignment.driver_id).filter(Boolean),
  );
  const assignedVehiclesByDriver = new Map<string, string[]>();
  for (const assignment of activeAssignments) {
    if (!assignment.driver_id) continue;
    const plates = assignedVehiclesByDriver.get(assignment.driver_id) ?? [];
    const plate = vehicleById.get(assignment.vehicle_id)?.plate;
    if (plate) plates.push(plate);
    assignedVehiclesByDriver.set(assignment.driver_id, plates);
  }
  const recentExpenses = [...data.expenses]
    .sort((left, right) => right.expense_date.localeCompare(left.expense_date))
    .slice(0, 8);
  const totalMonthExpenses = data.expenses
    .filter((expense) => expense.expense_date >= monthStart && expense.expense_date <= today)
    .reduce((total, expense) => total + expense.amount_vnd, 0);
  const totalMonthRevenues = data.revenues
    .filter((revenue) => revenue.revenue_date >= monthStart && revenue.revenue_date <= today)
    .reduce((total, revenue) => total + revenue.amount_vnd, 0);
  const totalMonthTaxes = data.revenues
    .filter((revenue) => revenue.revenue_date >= monthStart && revenue.revenue_date <= today)
    .reduce((total, revenue) => total + Math.round(revenue.amount_vnd * revenue.tax_rate_percent / 100), 0);
  const profitBeforeTax = totalMonthRevenues - totalMonthExpenses;
  const profitAfterTax = profitBeforeTax - totalMonthTaxes;
  const maintenanceCount = data.vehicles.filter(
    (vehicle) => vehicle.status === "maintenance",
  ).length;
  const readyCount = data.drivers.filter((driver) => driver.status === "active").length;
  const onTripCount = activeAssignments.length;
  const params = await searchParams;

  return (
    <DashboardShell displayName="Quản lý">
      <PageHeading
        eyebrow="TỔNG QUAN ĐỘI XE"
        title="Bảng điều hành"
        description="Quản lý phương tiện, bàn giao và chi phí của Hữu Tâm."
        aside={<span className="date-stamp">{formatDate(today)}</span>}
      />
      <Notice message={params.notice} />

      <section className="operations-command" aria-label="Trung tâm điều hành">
        <div className="operations-command-heading">
          <div>
            <p className="section-eyebrow">TRUNG TÂM ĐIỀU HÀNH</p>
            <h2>Tình trạng hoạt động hôm nay</h2>
          </div>
          <span className="operations-live"><i aria-hidden="true" />Dữ liệu hệ thống</span>
        </div>
        <div className="operations-kpi-grid">
          <article>
            <span>Đội xe</span>
            <strong>{data.vehicles.length}</strong>
            <small>{maintenanceCount} xe bảo dưỡng</small>
          </article>
          <article>
            <span>Tài xế sẵn sàng</span>
            <strong>{readyCount}</strong>
            <small>{activeDriverCount} đang hoạt động</small>
          </article>
          <article>
            <span>Đang điều xe</span>
            <strong>{onTripCount}</strong>
            <small>{data.vehicles.length - onTripCount} xe chưa giao</small>
          </article>
          <article>
            <span>Doanh thu tháng</span>
            <strong>{formatVnd(totalMonthRevenues)}</strong>
            <small>Trước thuế</small>
          </article>
        </div>
        <div className="operations-workgrid">
          <div className="operations-table">
            <div className="operations-table-heading">
              <strong>Hoạt động phương tiện</strong>
              <span>{data.vehicles.length} xe</span>
            </div>
            {data.vehicles.length ? (
              <div className="operations-table-scroll">
                <table>
                  <thead>
                    <tr><th>Phương tiện</th><th>Tài xế</th><th>Trạng thái</th><th>Tuyến</th></tr>
                  </thead>
                  <tbody>
                    {data.vehicles.slice(0, 8).map((vehicle) => {
                      const assignment = activeDriverByVehicle.get(vehicle.id);
                      return (
                        <tr key={vehicle.id}>
                          <td><strong>{vehicle.plate}</strong></td>
                          <td>{assignment?.driver_name ?? "Chưa phân công"}</td>
                          <td><span className={`operations-status status-${vehicle.status}`}>{vehicleStatusLabels[vehicle.status]}</span></td>
                          <td>{assignment?.route_origin && assignment.route_destination ? `${assignment.route_origin} → ${assignment.route_destination}` : "Chưa cập nhật"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="Chưa có phương tiện" description="Thêm phương tiện để bắt đầu điều hành." />
            )}
          </div>
          <aside className="operations-alerts">
            <strong>Cần xử lý</strong>
            <div><span>{maintenanceCount}</span><p>Xe đang bảo dưỡng</p></div>
            <div><span>{data.vehicles.length - onTripCount}</span><p>Xe chưa được giao</p></div>
            <div><span>{data.drivers.filter((driver) => driver.status === "inactive").length}</span><p>Tài xế đã nghỉ</p></div>
          </aside>
        </div>
      </section>

      <RevealSection className="metric-grid" id="overview" aria-label="Tổng quan">
        <article className="metric-card metric-primary">
          <span className="metric-label">Phương tiện</span>
          <strong>{data.vehicles.length.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">Trong danh sách quản lý</span>
        </article>
        <article className="metric-card">
          <span className="metric-label">Tài xế đang hoạt động</span>
          <strong>{activeDriverCount.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">Đang hoạt động trong danh sách</span>
        </article>
        <article className="metric-card">
          <span className="metric-label">Đang được phân công</span>
          <strong>{activeAssignments.length.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">Phân công hiện tại</span>
        </article>
        <article className="metric-card">
          <span className="metric-label">Chi phí đã ghi nhận tháng này</span>
          <strong className="metric-money">{formatVnd(totalMonthExpenses)}</strong>
          <span className="metric-footnote">Tính từ dữ liệu đã nhập</span>
        </article>
      </RevealSection>

      <RevealSection className="content-grid" id="vehicles">
        <div className="panel panel-wide">
          <div className="panel-heading">
            <div>
              <p className="section-eyebrow">DANH SÁCH PHƯƠNG TIỆN</p>
              <h2>Đội xe</h2>
            </div>
            <span className="panel-count">{data.vehicles.length} xe</span>
          </div>
          {data.vehicles.length ? (
            <div className="vehicle-list">
              {data.vehicles.map((vehicle) => {
                const assignment = activeDriverByVehicle.get(vehicle.id);
                return (
                  <article className="vehicle-row" key={vehicle.id}>
                    <div className="vehicle-identity">
                      {vehicle.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="admin-record-image" src={vehicle.image_url} alt={`Xe ${vehicle.plate}`} />
                      ) : (
                        <span className="vehicle-icon" aria-hidden="true">↗</span>
                      )}
                      <div>
                        <strong className="plate-number">{vehicle.plate}</strong>
                        <span className="vehicle-subtitle">
                          {vehicle.name || vehicle.vehicle_type || "Thông tin xe chưa cập nhật"}
                        </span>
                      </div>
                    </div>
                    <div className="vehicle-assignment">
                      <small>TÀI XẾ HIỆN TẠI</small>
                      <span>
                        {assignment
                          ? driverById.get(assignment.driver_id ?? "")?.name ?? assignment.driver_name
                          : "Chưa phân công"}
                      </span>
                    </div>
                    <span className={`status-pill status-${vehicle.status}`}>
                      {vehicleStatusLabels[vehicle.status]}
                    </span>
                    <form action={assignVehicleAction} className="inline-form assignment-form">
                      <input type="hidden" name="vehicle_id" value={vehicle.id} />
                      <label className="visually-hidden" htmlFor={`driver-${vehicle.id}`}>
                        Chọn tài xế nhận xe {vehicle.plate}
                      </label>
                      <select
                        id={`driver-${vehicle.id}`}
                        name="driver_id"
                        defaultValue={assignment?.driver_id ?? ""}
                      >
                        <option value="">Chưa phân công</option>
                        {data.drivers
                          .filter(
                            (driver) =>
                              driver.status === "active" &&
                              (!activeDriverIds.has(driver.id) ||
                                driver.id === assignment?.driver_id),
                          )
                          .map((driver) => (
                            <option key={driver.id} value={driver.id}>{driver.name}</option>
                          ))}
                      </select>
                      <label className="assignment-scheduled">
                        Ngày phân công
                        <input
                          name="scheduled_date"
                          type="date"
                          defaultValue={assignment?.scheduled_date ?? today}
                        />
                      </label>
                      <label className="assignment-origin">
                        Điểm xuất phát
                        <input name="route_origin" maxLength={300} defaultValue={assignment?.route_origin ?? ""} />
                      </label>
                      <label className="assignment-destination">
                        Điểm đến
                        <input name="route_destination" maxLength={300} defaultValue={assignment?.route_destination ?? ""} />
                      </label>
                      <label className="assignment-work">
                        Công việc / lịch trình
                        <input
                          name="note"
                          maxLength={1000}
                          defaultValue={assignment?.note ?? ""}
                          placeholder="Nội dung công việc cần làm"
                        />
                      </label>
                      <button className="button button-outline button-small">Cập nhật</button>
                    </form>
                    <form action={uploadVehicleImageAction} encType="multipart/form-data" className="image-upload-form">
                      <input type="hidden" name="vehicle_id" value={vehicle.id} />
                      <input name="image" type="file" accept="image/jpeg,image/png,image/webp" required />
                      <button className="button button-outline button-small">Tải ảnh xe</button>
                    </form>
                    {vehicle.image_url ? (
                      <form action={removeVehicleImageAction}>
                        <input type="hidden" name="vehicle_id" value={vehicle.id} />
                        <button className="button button-danger button-small">Xóa ảnh xe</button>
                      </form>
                    ) : null}
                    <details className="record-actions">
                      <summary>Sửa / xóa xe</summary>
                      <form action={updateVehicleAction} className="stack-form compact-form">
                        <input type="hidden" name="vehicle_id" value={vehicle.id} />
                        <label>Biển số xe<input name="plate" required defaultValue={vehicle.plate} /></label>
                        <label>Tên gọi<input name="name" defaultValue={vehicle.name ?? ""} /></label>
                        <label>Loại xe<input name="vehicle_type" defaultValue={vehicle.vehicle_type ?? ""} /></label>
                        <label>Mã định vị thiết bị<input name="traccar_unique_id" defaultValue={vehicle.traccar_unique_id ?? ""} /></label>
                        <label>Tình trạng
                          <select name="status" defaultValue={vehicle.status}>
                            {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                          </select>
                        </label>
                        <label>Số km<input name="odometer_km" inputMode="numeric" defaultValue={vehicle.odometer_km ?? ""} /></label>
                        <button className="button button-outline button-small">Lưu thay đổi</button>
                      </form>
                      <form action={deleteVehicleAction}>
                        <input type="hidden" name="vehicle_id" value={vehicle.id} />
                        <button className="button button-danger button-small" formAction={deleteVehicleAction}>Xóa phương tiện</button>
                      </form>
                    </details>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState title="Chưa có phương tiện" description="Thêm phương tiện để bắt đầu quản lý đội xe." />
          )}
        </div>

        <aside className="panel">
          <div className="panel-heading">
            <div>
              <p className="section-eyebrow">THÊM PHƯƠNG TIỆN</p>
              <h2>Thông tin xe</h2>
            </div>
          </div>
          <form action={createVehicleAction} className="stack-form compact-form">
            <label>Biển số xe<input name="plate" required maxLength={20} placeholder="Ví dụ: 77H25497" /></label>
            <label>Tên gọi nội bộ <span className="optional">Tùy chọn</span><input name="name" maxLength={100} /></label>
            <label>Loại xe <span className="optional">Tùy chọn</span><input name="vehicle_type" maxLength={80} /></label>
            <label>Mã định vị thiết bị <span className="optional">Tùy chọn</span><input name="traccar_unique_id" maxLength={100} /></label>
            <label>Tình trạng
              <select name="status" defaultValue="unknown">
                {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>Số km hiện tại <span className="optional">Để trống nếu chưa có</span><input name="odometer_km" inputMode="numeric" pattern="[0-9]*" /></label>
            <button className="button button-primary">Thêm phương tiện</button>
          </form>
          <p className="form-note">Chỉ nhập số liệu đã xác minh; thông tin chưa có sẽ để trống.</p>
        </aside>
      </RevealSection>

      <RevealSection className="content-grid lower-grid" id="drivers">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="section-eyebrow">HỒ SƠ NHÂN SỰ</p>
              <h2>Danh sách tài xế</h2>
            </div>
            <span className="panel-count">{activeDriverCount} đang hoạt động</span>
          </div>
          {data.drivers.length ? (
            <div className="driver-list">
              {data.drivers.map((driver) => {
                const assignedPlates = assignedVehiclesByDriver.get(driver.id) ?? [];
                return (
                  <article className="driver-management-row" key={driver.id}>
                    {driver.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="admin-record-image driver-record-image" src={driver.image_url} alt={driver.name} />
                    ) : (
                      <div className="driver-initial" aria-hidden="true">
                        {driver.name.trim().charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="driver-management-details">
                      <span className={`status-pill driver-status-${driver.status}`}>
                        {driver.status === "active" ? "Đang làm việc" : "Đã nghỉ"}
                      </span>
                      <small>
                        {assignedPlates.length
                          ? `Đang nhận xe: ${assignedPlates.join(", ")}`
                          : "Chưa được phân công xe"}
                      </small>
                    </div>
                    <form action={updateDriverAction} className="driver-edit-form">
                      <input type="hidden" name="driver_id" value={driver.id} />
                      <label className="visually-hidden" htmlFor={`driver-name-${driver.id}`}>
                        Họ tên tài xế
                      </label>
                      <input
                        id={`driver-name-${driver.id}`}
                        maxLength={100}
                        minLength={2}
                        name="name"
                        required
                        defaultValue={driver.name}
                      />
                      <label className="visually-hidden" htmlFor={`driver-status-${driver.id}`}>
                        Trạng thái làm việc
                      </label>
                      <select
                        id={`driver-status-${driver.id}`}
                        name="status"
                        defaultValue={driver.status}
                      >
                        <option value="active">Đang làm việc</option>
                        <option value="inactive">Đã nghỉ</option>
                      </select>
                      <button className="button button-outline button-small">Lưu</button>
                    </form>
                    <form action={deleteDriverAction}>
                      <input type="hidden" name="driver_id" value={driver.id} />
                      <button className="button button-danger button-small" formAction={deleteDriverAction}>Xóa</button>
                    </form>
                    <form action={uploadDriverImageAction} encType="multipart/form-data" className="image-upload-form">
                      <input type="hidden" name="driver_id" value={driver.id} />
                      <input name="image" type="file" accept="image/jpeg,image/png,image/webp" required />
                      <button className="button button-outline button-small">Tải ảnh tài xế</button>
                    </form>
                    {driver.image_url ? (
                      <form action={removeDriverImageAction}>
                        <input type="hidden" name="driver_id" value={driver.id} />
                        <button className="button button-danger button-small">Xóa ảnh tài xế</button>
                      </form>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Chưa có tài xế"
              description="Thêm hồ sơ tài xế để có thể phân công phương tiện."
            />
          )}
        </div>

        <aside className="panel">
          <div className="panel-heading">
            <div>
              <p className="section-eyebrow">BỔ SUNG NHÂN SỰ</p>
              <h2>Thêm tài xế</h2>
            </div>
          </div>
          <form action={createDriverAction} className="stack-form compact-form">
            <label>
              Họ và tên
              <input name="name" required minLength={2} maxLength={100} />
            </label>
            <button className="button button-primary">Thêm tài xế</button>
          </form>
          <p className="form-note">
            Khi chuyển tài xế sang trạng thái đã nghỉ, các lượt bàn giao hiện tại
            sẽ kết thúc và được giữ trong lịch sử.
          </p>
        </aside>
      </RevealSection>

      <RevealSection className="content-grid lower-grid">
        <div className="panel" id="history">
          <div className="panel-heading">
            <div><p className="section-eyebrow">BÀN GIAO</p><h2>Lịch sử phân công</h2></div>
            <span className="panel-count">{data.assignments.length} lượt</span>
          </div>
          {data.assignments.length ? (
            <div className="table-scroll">
              <table className="data-table">
                <thead><tr><th>Phương tiện</th><th>Tài xế</th><th>Bắt đầu</th><th>Kết thúc</th><th>Thao tác</th></tr></thead>
                <tbody>
                  {data.assignments.map((assignment) => (
                    <tr key={assignment.id}>
                      <td className="plate-number">{vehicleById.get(assignment.vehicle_id)?.plate ?? "Không khả dụng"}</td>
                      <td>{assignment.driver_name}</td>
                      <td>{formatDateTime(assignment.started_at)}</td>
                      <td>{assignment.ended_at ? formatDateTime(assignment.ended_at) : "Đang giữ xe"}</td>
                      <td>
                        <form action={deleteAssignmentAction}>
                          <input type="hidden" name="assignment_id" value={assignment.id} />
                          <button className="button button-danger button-small" formAction={deleteAssignmentAction}>Xóa</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Chưa có lịch sử bàn giao" description="Phân công xe để bắt đầu lưu lịch sử." />
          )}
        </div>

        <div className="panel" id="expenses">
          <div className="panel-heading">
            <div><p className="section-eyebrow">GHI NHẬN CHI PHÍ</p><h2>Khoản chi mới</h2></div>
          </div>
          {data.vehicles.length ? (
            <form action={createExpenseAction} className="stack-form compact-form">
              <label>Phương tiện<select name="vehicle_id" required>{data.vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.plate}</option>)}</select></label>
              <label>Loại chi phí<select name="category">{expenseCategories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label>Ngày chi<input name="expense_date" type="date" required defaultValue={today} /></label>
              <label>Số tiền (VNĐ)<input name="amount_vnd" type="number" inputMode="numeric" min="0" step="1" required /></label>
              <label>Số km lúc ghi nhận <span className="optional">Tùy chọn</span><input name="odometer_km" type="number" min="0" step="1" /></label>
              <label>Hạn tiếp theo <span className="optional">Tùy chọn</span><input name="due_date" type="date" /></label>
              <label>Ghi chú<input name="description" maxLength={1000} /></label>
              <button className="button button-primary">Lưu khoản chi</button>
            </form>
          ) : (
            <EmptyState title="Chưa có phương tiện" description="Cần có phương tiện trước khi ghi nhận chi phí." />
          )}
        </div>
      </RevealSection>

      <RevealSection className="panel history-panel">
        <div className="panel-heading">
          <div><p className="section-eyebrow">CHI PHÍ VẬN HÀNH</p><h2>Gần đây</h2></div>
        </div>
        {recentExpenses.length ? (
          <div className="expense-list">
            {recentExpenses.map((expense) => (
              <div className="expense-row" key={expense.id}>
                <div>
                  <strong>{expense.description || expenseLabels[expense.category]}</strong>
                  <small>{vehicleById.get(expense.vehicle_id)?.plate ?? "Phương tiện"} · {formatDate(expense.expense_date)} · {expenseLabels[expense.category]}</small>
                </div>
                <strong className="expense-amount">{formatVnd(expense.amount_vnd)}</strong>
                <details className="record-actions">
                  <summary>Sửa / xóa</summary>
                  <form action={updateExpenseAction} className="stack-form compact-form">
                    <input type="hidden" name="expense_id" value={expense.id} />
                    <label>Loại chi phí
                      <select name="category" defaultValue={expense.category}>
                        {expenseCategories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </label>
                    <label>Ngày chi<input name="expense_date" type="date" required defaultValue={expense.expense_date} /></label>
                    <label>Số tiền (VNĐ)<input name="amount_vnd" type="number" min="0" required defaultValue={expense.amount_vnd} /></label>
                    <label>Ghi chú<input name="description" maxLength={1000} defaultValue={expense.description} /></label>
                    <button className="button button-outline button-small">Lưu thay đổi</button>
                  </form>
                  <form action={deleteExpenseAction}>
                    <input type="hidden" name="expense_id" value={expense.id} />
                    <button className="button button-danger button-small" formAction={deleteExpenseAction}>Xóa chi phí</button>
                  </form>
                </details>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Chưa có chi phí" description="Chi phí sẽ hiển thị sau khi được ghi nhận." />
        )}
      </RevealSection>

      <RevealSection className="panel accounting-panel" id="accounting">
        <div className="panel-heading">
          <div>
            <p className="section-eyebrow">KHU VỰC QUẢN TRỊ</p>
            <h2>Tổng kết thu – chi hạch toán</h2>
          </div>
        </div>
        <div className="accounting-summary">
          <article><span>Doanh thu tháng</span><strong>{formatVnd(totalMonthRevenues)}</strong></article>
          <article><span>Chi phí tháng</span><strong>{formatVnd(totalMonthExpenses)}</strong></article>
          <article><span>Lợi nhuận trước thuế</span><strong>{formatVnd(profitBeforeTax)}</strong></article>
          <article><span>Thuế</span><strong>{formatVnd(totalMonthTaxes)}</strong></article>
          <article><span>Lợi nhuận sau thuế</span><strong>{formatVnd(profitAfterTax)}</strong></article>
        </div>
        {data.vehicles.length ? (
          <form action={createRevenueAction} className="stack-form accounting-form">
            <label>Phương tiện
              <select name="vehicle_id" required>
                {data.vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.plate}</option>)}
              </select>
            </label>
            <label>Ngày thu<input name="revenue_date" type="date" required defaultValue={today} /></label>
            <label>Số tiền thu (VNĐ)<input name="amount_vnd" type="number" min="0" step="1" required /></label>
            <label>Thuế suất (%)<input name="tax_rate_percent" type="number" min="0" max="100" step="0.01" defaultValue="0" required /></label>
            <label>Diễn giải<input name="description" maxLength={1000} /></label>
            <button className="button button-primary">Ghi doanh thu</button>
          </form>
        ) : null}
        {data.revenues.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Ngày</th><th>Phương tiện</th><th>Diễn giải</th><th>Doanh thu</th><th>Thuế</th><th>Xóa</th></tr></thead>
              <tbody>
                {data.revenues.map((revenue) => (
                  <tr key={revenue.id}>
                    <td>{formatDate(revenue.revenue_date)}</td>
                    <td>{vehicleById.get(revenue.vehicle_id)?.plate ?? "Không khả dụng"}</td>
                    <td>{revenue.description || "—"}</td>
                    <td>{formatVnd(revenue.amount_vnd)}</td>
                    <td>{formatVnd(Math.round(revenue.amount_vnd * revenue.tax_rate_percent / 100))}</td>
                    <td>
                      <form action={deleteRevenueAction}>
                        <input type="hidden" name="revenue_id" value={revenue.id} />
                        <button className="button button-danger button-small">Xóa</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Chưa có doanh thu" description="Ghi nhận doanh thu để đối chiếu thu – chi." />
        )}
      </RevealSection>

      <p className="data-note">
        Hữu Tâm chân thành cảm ơn quý khách hàng đã tin tưởng. Uy tín – Tận tâm – Chu đáo –
        luôn đồng hành an toàn cùng quý khách.
      </p>
    </DashboardShell>
  );
}

export default async function ManagerPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  await connection();
  await requireAdmin();

  return (
    <Suspense fallback={<main className="workspace">Đang tải khu quản trị…</main>}>
      <ManagerDashboard searchParams={searchParams} />
    </Suspense>
  );
}
