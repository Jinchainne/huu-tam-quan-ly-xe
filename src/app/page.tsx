import Link from "next/link";
import { Suspense } from "react";
import { PublicFleetData } from "./public-fleet-data";
import { BrandMark } from "./brand-mark";
import { PwaInstallButton } from "./pwa-install-button";

export const instant = false;

export default function HomePage() {
  return (
    <div className="public-shell">
      <main className="public-main">
        <section className="web-showcase" id="overview">
          <header className="showcase-actions">
            <Link className="mobile-showcase-brand" href="/" aria-label="Hữu Tâm, trang đội xe">
              <BrandMark className="mobile-showcase-mark" />
              <strong>Hữu Tâm</strong>
            </Link>
            <span className="mobile-notification" aria-label="Thông báo">♧</span>
            <PwaInstallButton />
            <Link className="button button-primary public-admin-link" href="/admin">
              Quản trị <span aria-hidden="true">↗</span>
            </Link>
          </header>

          <div className="web-showcase-copy">
            <BrandMark className="web-brand-mark" />
            <h1>Hữu Tâm</h1>
            <p className="web-brand-subtitle">HỆ THỐNG QUẢN LÝ XE</p>
            <p className="web-brand-description">
              Quản lý phương tiện, phân công tài xế và theo dõi chi phí vận hành
              trên một hệ thống.
            </p>
            <div className="web-feature-list" aria-label="Chức năng">
              <span><i aria-hidden="true">▰</i>Quản lý phương tiện</span>
              <span><i aria-hidden="true">♙</i>Phân công tài xế</span>
              <span><i aria-hidden="true">₫</i>Theo dõi chi phí</span>
            </div>
            <a className="web-scroll-link" href="#vehicles">
              Xem thông tin đội xe <span aria-hidden="true">↓</span>
            </a>
          </div>

          <Suspense
            fallback={
              <div className="preview-laptop-stage">
                <div className="preview-loading">Đang tải bảng điều hành…</div>
              </div>
            }
          >
            <PublicFleetData />
          </Suspense>
        </section>
      </main>

      <footer className="public-footer">
        <span>HỮU TÂM <i>·</i> ĐỘI XE</span>
        <span>Dữ liệu đồng bộ từ hệ thống quản lý đội xe.</span>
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
