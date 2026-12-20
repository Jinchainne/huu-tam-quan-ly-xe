import { requireRole } from "@/lib/auth";
import { DashboardShell, EmptyState, Notice, PageHeading, expenseLabels, formatDate, formatVnd, todayInVietnam, vehicleStatusLabels } from "../ui";
import { assignVehicleAction, createDriverAction, createExpenseAction, createVehicleAction } from "../actions";

export const instant = false;

const expenseCategories = Object.entries(expenseLabels);
const statuses = Object.entries(vehicleStatusLabels);

export default async function ManagerPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { supabase, profile } = await requireRole("manager");
  const today = todayInVietnam();
  const monthStart = `${today.slice(0, 7)}-01`;
  const [vehiclesResult, driversResult, assignmentsResult, expensesResult, monthExpensesResult] = await Promise.all([
    supabase.from("vehicles").select("*").order("plate"),
    supabase.from("profiles").select("*").eq("role", "driver").order("full_name"),
    supabase.from("vehicle_assignments").select("*").is("ended_at", null),
    supabase.from("vehicle_expenses").select("*").order("expense_date", { ascending: false }).limit(8),
    supabase.from("vehicle_expenses").select("amount_vnd").gte("expense_date", monthStart).lte("expense_date", today),
  ]);

  if (vehiclesResult.error || driversResult.error || assignmentsResult.error || expensesResult.error || monthExpensesResult.error) {
    throw new Error("Không thể tải dữ liệu quản lý đội xe.");
  }

  const vehicles = vehiclesResult.data;
  const drivers = driversResult.data;
  const assignments = assignmentsResult.data;
  const expenses = expensesResult.data;
  const driverById = new Map(drivers.map((driver) => [driver.id, driver]));
  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const activeDriverByVehicle = new Map(assignments.map((item) => [item.vehicle_id, item.driver_id]));
  const params = await searchParams;
  const totalMonthExpenses = monthExpensesResult.data.reduce((total, expense) => total + expense.amount_vnd, 0);

  return (
    <DashboardShell profile={profile}>
      <PageHeading
        eyebrow="TỔNG QUAN ĐỘI XE"
        title="Bảng điều hành"
        description="Theo dõi phương tiện, tài xế và hoạt động vận hành của Hữu Tâm."
        aside={<span className="date-stamp">{formatDate(today)}</span>}
      />
      <Notice message={params.notice} />

      <section className="metric-grid" aria-label="Tổng quan">
        <article className="metric-card metric-primary">
          <span className="metric-label">Phương tiện</span>
          <strong>{vehicles.length.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">Trong danh sách quản lý</span>
        </article>
        <article className="metric-card">
          <span className="metric-label">Tài xế</span>
          <strong>{drivers.filter((driver) => driver.is_active).length.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">Tài khoản đang hoạt động</span>
        </article>
        <article className="metric-card">
          <span className="metric-label">Đang được phân công</span>
          <strong>{assignments.length.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">Phân công hiện tại</span>
        </article>
        <article className="metric-card">
          <span className="metric-label">Chi phí đã ghi nhận tháng này</span>
          <strong className="metric-money">{formatVnd(totalMonthExpenses)}</strong>
          <span className="metric-footnote">Tính từ dữ liệu chi phí đã nhập</span>
        </article>
      </section>

      <section className="content-grid">
        <div className="panel panel-wide">
          <div className="panel-heading">
            <div>
              <p className="section-eyebrow">DANH SÁCH PHƯƠNG TIỆN</p>
              <h2>Đội xe</h2>
            </div>
            <span className="panel-count">{vehicles.length} xe</span>
          </div>
          {vehicles.length ? (
            <div className="vehicle-list">
              {vehicles.map((vehicle) => {
                const driverId = activeDriverByVehicle.get(vehicle.id);
                const driver = driverId ? driverById.get(driverId) : undefined;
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
                      <span>{driver?.full_name ?? "Chưa phân công"}</span>
                    </div>
                    <span className={`status-pill status-${vehicle.status}`}>
                      {vehicleStatusLabels[vehicle.status]}
                    </span>
                    <form action={assignVehicleAction} className="inline-form assignment-form">
                      <input type="hidden" name="vehicle_id" value={vehicle.id} />
                      <label className="visually-hidden" htmlFor={`driver-${vehicle.id}`}>Phân công tài xế cho {vehicle.plate}</label>
                      <select id={`driver-${vehicle.id}`} name="driver_id" defaultValue={driverId ?? ""}>
                        <option value="">Chưa phân công</option>
                        {drivers.filter((item) => item.is_active).map((item) => (
                          <option key={item.id} value={item.id}>{item.full_name}</option>
                        ))}
                      </select>
                      <button className="button button-outline button-small">Cập nhật</button>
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
            <div><p className="section-eyebrow">ĐỘI NGŨ</p><h2>Tài khoản tài xế</h2></div>
            <span className="panel-count">{drivers.length} tài khoản</span>
          </div>
          {drivers.length ? (
            <div className="driver-list">
              {drivers.map((driver) => (
                <div className="driver-row" key={driver.id}>
                  <span className="user-avatar" aria-hidden="true">{driver.full_name.trim().charAt(0).toUpperCase()}</span>
                  <div className="driver-detail"><strong>{driver.full_name}</strong><small>@{driver.username}</small></div>
                  <span className={`status-pill ${driver.is_active ? "status-active" : "status-inactive"}`}>
                    {driver.is_active ? "Đang hoạt động" : "Đã khóa"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Chưa có tài khoản tài xế" description="Tạo tài khoản khi có thông tin tài xế thật." />
          )}
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div><p className="section-eyebrow">TẠO TÀI KHOẢN</p><h2>Thêm tài xế</h2></div>
          </div>
          <form action={createDriverAction} className="stack-form compact-form">
            <label>Họ và tên<input name="full_name" required maxLength={100} /></label>
            <label>Tên đăng nhập<input name="username" required minLength={3} maxLength={40} autoComplete="off" /></label>
            <label>Mật khẩu tạm<input name="temporary_password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /></label>
            <button className="button button-primary">Tạo tài khoản tài xế</button>
          </form>
          <p className="form-note">Tài xế sẽ được yêu cầu đổi mật khẩu khi đăng nhập lần đầu.</p>
        </div>
      </section>

      <section className="content-grid lower-grid">
        <div className="panel">
          <div className="panel-heading">
            <div><p className="section-eyebrow">CHI PHÍ VẬN HÀNH</p><h2>Gần đây</h2></div>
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
            <EmptyState title="Chưa có chi phí" description="Chi phí sẽ hiển thị sau khi được ghi nhận." />
          )}
        </div>
        <div className="panel">
          <div className="panel-heading">
            <div><p className="section-eyebrow">GHI NHẬN CHI PHÍ</p><h2>Khoản chi mới</h2></div>
          </div>
          {vehicles.length ? (
            <form action={createExpenseAction} className="stack-form compact-form">
              <label>Phương tiện<select name="vehicle_id" required>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.plate}</option>)}</select></label>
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

      <p className="data-note">Dữ liệu hiển thị từ hệ thống Supabase. Tài khoản không tự tạo và không có dữ liệu vận hành giả lập.</p>
    </DashboardShell>
  );
}
