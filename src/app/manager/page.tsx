import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-session";
import { getFleetData } from "@/lib/fleet-store";
import { createExpenseAction, createVehicleAction, assignVehicleAction } from "../actions";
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
  const drivers = new Set(activeAssignments.map((item) => item.driver_name));
  const recentExpenses = [...data.expenses]
    .sort((left, right) => right.expense_date.localeCompare(left.expense_date))
    .slice(0, 8);
  const totalMonthExpenses = data.expenses
    .filter((expense) => expense.expense_date >= monthStart && expense.expense_date <= today)
    .reduce((total, expense) => total + expense.amount_vnd, 0);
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

      <section className="metric-grid" aria-label="Tổng quan">
        <article className="metric-card metric-primary">
          <span className="metric-label">Phương tiện</span>
          <strong>{data.vehicles.length.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">Trong danh sách quản lý</span>
        </article>
        <article className="metric-card">
          <span className="metric-label">Tài xế đang được giao xe</span>
          <strong>{drivers.size.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">Theo phân công hiện tại</span>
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
      </section>

      <section className="content-grid">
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
                      <span className="vehicle-icon" aria-hidden="true">↗</span>
                      <div>
                        <strong className="plate-number">{vehicle.plate}</strong>
                        <span className="vehicle-subtitle">
                          {vehicle.name || vehicle.vehicle_type || "Thông tin xe chưa cập nhật"}
                        </span>
                      </div>
                    </div>
                    <div className="vehicle-assignment">
                      <small>TÀI XẾ HIỆN TẠI</small>
                      <span>{assignment?.driver_name ?? "Chưa phân công"}</span>
                    </div>
                    <span className={`status-pill status-${vehicle.status}`}>
                      {vehicleStatusLabels[vehicle.status]}
                    </span>
                    <form action={assignVehicleAction} className="inline-form assignment-form">
                      <input type="hidden" name="vehicle_id" value={vehicle.id} />
                      <label className="visually-hidden" htmlFor={`driver-${vehicle.id}`}>
                        Tên tài xế nhận xe {vehicle.plate}
                      </label>
                      <input
                        id={`driver-${vehicle.id}`}
                        name="driver_name"
                        defaultValue={assignment?.driver_name ?? ""}
                        maxLength={100}
                        placeholder="Tên tài xế"
                      />
                      <button className="button button-outline button-small">Bàn giao</button>
                    </form>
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
      </section>

      <section className="content-grid lower-grid">
        <div className="panel">
          <div className="panel-heading">
            <div><p className="section-eyebrow">BÀN GIAO</p><h2>Lịch sử phân công</h2></div>
            <span className="panel-count">{data.assignments.length} lượt</span>
          </div>
          {data.assignments.length ? (
            <div className="table-scroll">
              <table className="data-table">
                <thead><tr><th>Phương tiện</th><th>Tài xế</th><th>Bắt đầu</th><th>Kết thúc</th></tr></thead>
                <tbody>
                  {data.assignments.map((assignment) => (
                    <tr key={assignment.id}>
                      <td className="plate-number">{vehicleById.get(assignment.vehicle_id)?.plate ?? "Không khả dụng"}</td>
                      <td>{assignment.driver_name}</td>
                      <td>{formatDateTime(assignment.started_at)}</td>
                      <td>{assignment.ended_at ? formatDateTime(assignment.ended_at) : "Đang giữ xe"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Chưa có lịch sử bàn giao" description="Phân công xe để bắt đầu lưu lịch sử." />
          )}
        </div>

        <div className="panel">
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
      </section>

      <section className="panel history-panel">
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
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Chưa có chi phí" description="Chi phí sẽ hiển thị sau khi được ghi nhận." />
        )}
      </section>

      <p className="data-note">Dữ liệu được lưu bền vững trong Vercel Blob. Nhân viên xem trang công khai; chỉ quản trị viên được cập nhật.</p>
    </DashboardShell>
  );
}

export default async function ManagerPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  await requireAdmin();

  return (
    <Suspense fallback={<main className="workspace">Đang tải khu quản trị…</main>}>
      <ManagerDashboard searchParams={searchParams} />
    </Suspense>
  );
}
