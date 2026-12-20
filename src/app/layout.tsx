import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hữu Tâm | Quản lý đội xe",
  description: "Hệ thống nội bộ quản lý phương tiện, phân công tài xế và chi phí vận hành Hữu Tâm.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
