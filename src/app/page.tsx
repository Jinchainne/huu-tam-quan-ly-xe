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
          <div className="fleet-map-panel">
            <div className="fleet-map-header">
              <span className="fleet-map-pin" aria-hidden="true">⌖</span>
              <span className="fleet-map-location">
                <strong>Quy Nhơn</strong>
                <small>Khu vực đội xe · Việt Nam</small>
              </span>
              <span className="fleet-map-gps">
                <span aria-hidden="true" />
                Chưa kết nối GPS
              </span>
            </div>
            <div className="fleet-map-view">
              <iframe
                className="fleet-map-frame"
                title="Google Maps khu vực Quy Nhơn"
                src="https://www.google.com/maps?q=Quy+Nhon%2C+Binh+Dinh%2C+Vietnam&z=12&output=embed"
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
              <a
                className="fleet-map-open"
                href="https://www.google.com/maps/search/?api=1&query=Quy%20Nhon%2C%20Binh%20Dinh%2C%20Vietnam"
                target="_blank"
                rel="noreferrer"
              >
                Mở Google Maps <span aria-hidden="true">↗</span>
              </a>
            </div>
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
