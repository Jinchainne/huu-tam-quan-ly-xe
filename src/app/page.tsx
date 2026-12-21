import Link from "next/link";
import { Suspense } from "react";
import { PublicFleetData } from "./public-fleet-data";

export const instant = false;

export default function HomePage() {
  return (
    <div className="public-shell">
      <header className="public-header">
        <Link className="public-brand" href="/" aria-label="Hữu Tâm, trang đội xe">
          <span className="brand-mark brand-mark-small" aria-hidden="true">HT</span>
          <span>
            <strong>Hữu Tâm</strong>
            <small>ĐỘI XE · THÔNG TIN VẬN HÀNH</small>
          </span>
        </Link>
        <nav className="public-nav" aria-label="Điều hướng">
          <a href="#vehicles">Đội xe</a>
          <a href="#history">Bàn giao</a>
          <a href="#expenses">Chi phí</a>
        </nav>
        <div className="public-actions">
          <Link className="public-login-link" href="/login">Đăng nhập nhân viên</Link>
          <Link className="button button-primary public-admin-link" href="/admin">
            Quản trị <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      <main className="public-main">
        <section className="fleet-hero">
          <div className="fleet-hero-copy">
            <p className="hero-eyebrow"><span aria-hidden="true" /> CỔNG THÔNG TIN ĐỘI XE</p>
            <h1>Vận hành <em>rõ ràng.</em><br />Mỗi chuyến đi an tâm.</h1>
            <p className="hero-description">
              Thông tin phương tiện, lịch sử bàn giao và chi phí vận hành của Hữu Tâm,
              được cập nhật từ dữ liệu hệ thống.
            </p>
            <a className="hero-cta" href="#vehicles">
              Khám phá đội xe <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="fleet-hero-art" aria-hidden="true">
            <div className="hero-orbit hero-orbit-one" />
            <div className="hero-orbit hero-orbit-two" />
            <div className="hero-road">
              <span className="road-dash" />
              <span className="road-dash" />
              <span className="road-dash" />
            </div>
            <div className="hero-art-label"><span>HT</span><small>FLEET<br />OVERVIEW</small></div>
            <span className="hero-coordinate">10°46&apos;N&nbsp; 106°42&apos;E</span>
          </div>
        </section>

        <Suspense fallback={<div className="public-loading" role="status">Đang tải thông tin đội xe…</div>}>
          <PublicFleetData />
        </Suspense>
      </main>

      <footer className="public-footer">
        <span>HỮU TÂM <i>·</i> ĐỘI XE</span>
        <span>Dữ liệu hiển thị theo thời điểm truy cập.</span>
        <Link href="/admin">Đăng nhập quản trị <span aria-hidden="true">↗</span></Link>
      </footer>
    </div>
  );
}
