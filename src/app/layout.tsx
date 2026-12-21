import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "./pwa-register";

export const metadata: Metadata = {
  title: "Hữu Tâm | Quản lý đội xe",
  description: "Tra cứu đội xe Hữu Tâm; khu vực quản trị yêu cầu mật khẩu.",
  applicationName: "Hữu Tâm",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Hữu Tâm",
  },
  icons: {
    icon: "/brand-logo.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#2161c2",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body>
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
