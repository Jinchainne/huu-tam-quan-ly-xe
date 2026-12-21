import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hữu Tâm | Quản lý đội xe",
  description: "Tra cứu đội xe Hữu Tâm; khu vực quản trị yêu cầu mật khẩu.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
