import Link from "next/link";
import { Suspense } from "react";
import { PublicFleetData } from "./public-fleet-data";
import { BrandMark } from "./brand-mark";
import { PwaInstallButton } from "./pwa-install-button";

export const instant = false;

export default function HomePage() {
  return (
    <div className="public-shell">
      <header className="public-header">
        <Link className="public-brand" href="/" aria-label="Hữu Tâm, trang đội xe">
          <BrandMark className="public-brand-mark" />
          <span>
            <strong>Hữu Tâm</strong>
            <small>HỆ THỐNG QUẢN LÝ XE</small>
          </span>
        </Link>
        <nav className="public-nav" aria-label="Điều hướng">
          <a href="#vehicles">Đội xe</a>
          <a href="#drivers">Tài xế</a>
          <a href="#history">Bàn giao</a>
          <a href="#expenses">Chi phí</a>
        </nav>
        <div className="public-actions">
          <PwaInstallButton />
          <Link className="button button-primary public-admin-link" href="/admin">
            Quản trị <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      <main className="public-main">
        <section className="fleet-hero" id="overview">
          <div className="fleet-hero-copy">
            <div className="hero-brand-lockup">
              <BrandMark className="hero-brand-mark" />
              <span>
                <strong>Hữu Tâm</strong>
                <small>HỆ THỐNG QUẢN LÝ XE</small>
              </span>
            </div>
            <p className="hero-eyebrow"><span aria-hidden="true" /> CỔNG THÔNG TIN ĐỘI XE</p>
            <h1>Quản lý phương tiện,<br /><em>vận hành an tâm.</em></h1>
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
      <nav className="mobile-tabbar public-tabbar" aria-label="Điều hướng nhanh">
        <a href="#overview"><span aria-hidden="true">⌂</span><small>Tổng quan</small></a>
        <a href="#vehicles"><span aria-hidden="true">▰</span><small>Phương tiện</small></a>
        <a href="#drivers"><span aria-hidden="true">♙</span><small>Tài xế</small></a>
        <a href="#expenses"><span aria-hidden="true">₫</span><small>Chi phí</small></a>
      </nav>
    </div>
  );
}
