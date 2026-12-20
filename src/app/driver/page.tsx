import { requireRole } from "@/lib/auth";
import { DashboardShell, EmptyState, Notice, PageHeading, expenseLabels, formatDate, formatDateTime, formatVnd, todayInVietnam, vehicleStatusLabels } from "../ui";
import { createExpenseAction } from "../actions";

export const instant = false;

export default async function DriverPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { supabase, profile } = await requireRole("driver");
  const [assignmentsResult, expensesResult] = await Promise.all([
    supabase.from("vehicle_assignments").select("*").eq("driver_id", profile.id).order("started_at", { ascending: false }),
    supabase.from("vehicle_expenses").select("*").eq("created_by", profile.id).order("expense_date", { ascending: false }).limit(12),
  ]);

  if (assignmentsResult.error || expensesResult.error) {
    throw new Error("Không thể tải dữ liệu tài xế.");
  }

  const assignments = assignmentsResult.data;
  const expenses = expensesResult.data;
  const vehicleIds = [...new Set(assignments.map((item) => item.vehicle_id))];
  const vehiclesResult = vehicleIds.length
    ? await supabase.from("vehicles").select("*").in("id", vehicleIds)
    : { data: [], error: null };
  if (vehiclesResult.error) throw new Error("Không thể tải thông tin phương tiện.");

  const vehicleById = new Map(vehiclesResult.data.map((vehicle) => [vehicle.id, vehicle]));
  const activeAssignments = assignments.filter((item) => item.ended_at === null);
  const activeVehicles = activeAssignments
    .map((item) => vehicleById.get(item.vehicle_id))
    .filter((vehicle) => vehicle !== undefined);
  const params = await searchParams;
  const today = todayInVietnam();

  return (
    <DashboardShell profile={profile}>
      <PageHeading
        eyebrow="KHU VỰC TÀI XẾ"
        title={`Xin chào, ${profile.full_name}`}
        description="Xem phương tiện đang được giao và ghi nhận các khoản chi phát sinh."
        aside={<span className="date-stamp">{formatDate(today)}</span>}
      />
      <Notice message={params.notice} />

      <section className="panel driver-assignment-panel">
        <div className="panel-heading">
          <div><p className="section-eyebrow">PHÂN CÔNG HIỆN TẠI</p><h2>Phương tiện được giao</h2></div>
          <span className="panel-count">{activeVehicles.length} xe</span>
        </div>
        {activeVehicles.length ? (
          <div className="driver-vehicle-grid">
            {activeVehicles.map((vehicle) => (
              <article className="driver-vehicle-card" key={vehicle.id}>
                <div className="driver-vehicle-top">
                  <span className="vehicle-icon" aria-hidden="true">↗</span>
                  <span className={`status-pill status-${vehicle.status}`}>{vehicleStatusLabels[vehicle.status]}</span>
                </div>
                <strong className="plate-number">{vehicle.plate}</strong>
                <span className="vehicle-subtitle">{vehicle.name || vehicle.vehicle_type || "Thông tin xe chưa cập nhật"}</span>
                <div className="driver-vehicle-data">
                  <span>Số km gần nhất</span>
                  <strong>{vehicle.odometer_km === null ? "Chưa cập nhật" : `${new Intl.NumberFormat("vi-VN").format(vehicle.odometer_km)} km`}</strong>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="Chưa có xe được phân công" description="Khi quản lý giao xe, thông tin sẽ xuất hiện tại đây." />
        )}
      </section>

      <section className="content-grid driver-content-grid">
        <div className="panel">
          <div className="panel-heading">
            <div><p className="section-eyebrow">CHI PHÍ CỦA TÔI</p><h2>Đã ghi nhận</h2></div>
          </div>
          {expenses.length ? (
            <div className="expense-list">
              {expenses.map((expense) => (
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
            <EmptyState title="Chưa có khoản chi nào" description="Các khoản chi do bạn ghi nhận sẽ hiển thị tại đây." />
          )}
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div><p className="section-eyebrow">NHẬP LIỆU</p><h2>Ghi nhận chi phí</h2></div>
          </div>
          {activeVehicles.length ? (
            <form action={createExpenseAction} className="stack-form compact-form">
              <label>Phương tiện<select name="vehicle_id" required>{activeVehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.plate}</option>)}</select></label>
              <label>Loại chi phí<select name="category">{Object.entries(expenseLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label>Ngày chi<input name="expense_date" type="date" required defaultValue={today} /></label>
              <label>Số tiền (VNĐ)<input name="amount_vnd" type="number" inputMode="numeric" min="0" step="1" required /></label>
              <label>Số km lúc ghi nhận <span className="optional">Tùy chọn</span><input name="odometer_km" type="number" min="0" step="1" /></label>
              <label>Hạn tiếp theo <span className="optional">Tùy chọn</span><input name="due_date" type="date" /></label>
              <label>Ghi chú<input name="description" maxLength={1000} /></label>
              <button className="button button-primary">Lưu khoản chi</button>
            </form>
          ) : (
            <EmptyState title="Chưa thể ghi nhận chi phí" description="Bạn cần được phân công xe đang hoạt động trước khi thêm chi phí." />
          )}
        </div>
      </section>

      <section className="panel history-panel">
        <div className="panel-heading">
          <div><p className="section-eyebrow">LỊCH SỬ GIAO XE</p><h2>Các lần phân công</h2></div>
        </div>
        {assignments.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Phương tiện</th><th>Bắt đầu</th><th>Kết thúc</th><th>Ghi chú</th></tr></thead>
              <tbody>
                {assignments.map((assignment) => (
                  <tr key={assignment.id}>
                    <td className="plate-number">{vehicleById.get(assignment.vehicle_id)?.plate ?? "Không khả dụng"}</td>
                    <td>{formatDateTime(assignment.started_at)}</td>
                    <td>{assignment.ended_at ? formatDateTime(assignment.ended_at) : <span className="status-text-active">Đang giữ xe</span>}</td>
                    <td>{assignment.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Chưa có lịch sử phân công" description="Lịch sử sẽ được cập nhật khi quản lý phân công phương tiện." />
        )}
      </section>
      <p className="data-note">Bạn chỉ xem được thông tin liên quan đến tài khoản và phương tiện được phân công.</p>
    </DashboardShell>
  );
}
