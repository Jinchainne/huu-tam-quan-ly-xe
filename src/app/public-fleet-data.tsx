import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  PublicAssignment,
  PublicExpense,
  PublicVehicle,
} from "@/lib/supabase/database.types";
import {
  expenseLabels,
  formatDate,
  formatDateTime,
  formatVnd,
  vehicleStatusLabels,
} from "./ui";

export async function PublicFleetData() {
  await connection();

  const supabase = await createSupabaseServerClient();
  let vehicles: PublicVehicle[] = [];
  let assignments: PublicAssignment[] = [];
  let expenses: PublicExpense[] = [];
  let loadError: string | null = null;

  if (!supabase) {
    loadError = "Chưa cấu hình kết nối dữ liệu Supabase.";
  } else {
    const [vehiclesResult, assignmentsResult, expensesResult] = await Promise.all([
      supabase.rpc("get_public_vehicles"),
      supabase.rpc("get_public_assignments"),
      supabase.rpc("get_public_expenses"),
    ]);

    if (vehiclesResult.error || assignmentsResult.error || expensesResult.error) {
      console.error("Không thể tải trang đội xe công khai.", {
        vehicles: vehiclesResult.error,
        assignments: assignmentsResult.error,
        expenses: expensesResult.error,
      });
      loadError = "Không thể tải dữ liệu. Hãy kiểm tra Supabase và chạy migration công khai.";
    } else {
      vehicles = vehiclesResult.data;
      assignments = assignmentsResult.data;
      expenses = expensesResult.data;
    }
  }

  const activeCount = vehicles.filter((vehicle) => vehicle.status === "active").length;
  const assignedCount = vehicles.filter((vehicle) => vehicle.driver_name !== null).length;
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

      {loadError ? (
        <div className="public-error" role="alert">
          <strong>Dữ liệu chưa sẵn sàng</strong>
          <p>{loadError}</p>
        </div>
      ) : (
        <>
          <section className="public-metrics" aria-label="Tổng quan đội xe">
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
              <span>ĐANG PHÂN CÔNG</span>
              <strong>{assignedCount.toString().padStart(2, "0")}</strong>
              <small>Phân công hiện tại</small>
            </article>
            <article className="public-metric public-metric-highlight">
              <span>CHI PHÍ ĐÃ GHI NHẬN</span>
              <strong>{formatVnd(totalExpenses)}</strong>
              <small>Tổng các khoản trong hệ thống</small>
            </article>
          </section>

          <section className="public-section" id="vehicles">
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
                        <strong>{vehicle.driver_name || "Chưa phân công"}</strong>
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
          </section>

          <section className="public-data-grid">
            <div className="public-section" id="history">
              <div className="public-section-heading">
                <div>
                  <p className="section-eyebrow">02 / LỊCH SỬ</p>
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
                        <tr key={`${assignment.plate}-${assignment.started_at}-${index}`}>
                          <td className="plate-number">{assignment.plate}</td>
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
                  <p className="section-eyebrow">03 / CHI PHÍ</p>
                  <h2>Chi phí vận hành</h2>
                </div>
                <span className="panel-count">{expenses.length} khoản</span>
              </div>
              {expenses.length ? (
                <div className="public-expense-list">
                  {expenses.map((expense, index) => (
                    <article
                      className="public-expense-row"
                      key={`${expense.plate}-${expense.expense_date}-${expense.amount_vnd}-${index}`}
                    >
                      <div className="expense-date-mark">{formatDate(expense.expense_date).slice(0, 2)}</div>
                      <div className="public-expense-copy">
                        <strong>{expense.description || expenseLabels[expense.category]}</strong>
                        <small>
                          {expense.plate} · {expenseLabels[expense.category]} · {expense.created_by_name}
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
          </section>
        </>
      )}
    </>
  );
}
