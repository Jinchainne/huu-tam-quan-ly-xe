"use server";

import { redirect } from "next/navigation";
import { clearAdminSession, createAdminSession, verifyAdminPassword } from "@/lib/admin-session";

export async function signInMobileAdmin(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  if (!password || !verifyAdminPassword(password)) {
    redirect("/mobile?admin_error=1");
  }
  await createAdminSession();
  redirect("/mobile");
}

export async function signOutMobileAdmin() {
  await clearAdminSession();
  redirect("/mobile");
}
