import { hasAdminSession } from "@/lib/admin-session";
import { getFleetData, isFleetStorageConfigured } from "@/lib/fleet-store";
import { MobileApp } from "./mobile-app";

export const instant = false;

export default async function MobilePage({
  searchParams,
}: {
  searchParams: Promise<{ admin_error?: string }>;
}) {
  const [isAdmin, params] = await Promise.all([
    hasAdminSession(),
    searchParams,
  ]);
  const data = isFleetStorageConfigured()
    ? await getFleetData()
    : { vehicles: [], drivers: [], assignments: [], expenses: [], revenues: [] };

  return (
    <MobileApp
      data={data}
      isAdmin={isAdmin}
      adminError={params.admin_error === "1"}
    />
  );
}
