import "server-only";

import { redirect } from "next/navigation";
import type { AppRole } from "./supabase/database.types";
import { createSupabaseServerClient } from "./supabase/server";

export async function getCurrentProfile() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw new Error("Không thể xác thực phiên đăng nhập.");
  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, username, full_name, role, is_active, must_change_password, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error("Không thể tải quyền tài khoản.");
  if (!profile) return null;

  return { supabase, profile };
}

export async function requireRole(role: AppRole) {
  const current = await getCurrentProfile();
  if (!current) redirect("/login");

  const { profile } = current;
  if (!profile.is_active) redirect("/login?status=inactive");
  if (profile.must_change_password) redirect("/change-password");
  if (profile.role !== role) {
    redirect(profile.role === "manager" ? "/manager" : "/driver");
  }

  return current;
}

export async function requireSignedInProfile() {
  const current = await getCurrentProfile();
  if (!current) redirect("/login");
  if (!current.profile.is_active) redirect("/login?status=inactive");
  if (current.profile.must_change_password) redirect("/change-password");
  return current;
}
