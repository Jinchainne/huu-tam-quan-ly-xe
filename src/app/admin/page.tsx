import { PortalLoginPage } from "../portal-login";
import { Suspense } from "react";

export const instant = false;

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<main className="login-page" />}>
      <PortalLoginPage />
    </Suspense>
  );
}
