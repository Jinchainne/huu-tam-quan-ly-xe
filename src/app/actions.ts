"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile, requireRole, requireSignedInProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv, usernameToInternalEmail } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type FormState = { error?: string };

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,40}$/, "Tên đăng nhập gồm 3–40 ký tự chữ, số, dấu chấm, gạch dưới hoặc gạch ngang.");

export async function signInAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({
      username: usernameSchema,
      password: z.string().min(1).max(128),
      expected_role: z.union([z.literal(""), z.enum(["manager", "driver"])]),
    })
    .safeParse({
      username: formData.get("username"),
      password: formData.get("password"),
      expected_role: formData.get("expected_role") ?? "",
    });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Thông tin đăng nhập chưa hợp lệ." };
  if (!getSupabasePublicEnv()) return { error: "Ứng dụng chưa được kết nối Supabase." };

  const current = await getCurrentProfile();
  if (current) {
    redirect(current.profile.role === "manager" ? "/manager" : "/driver");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Ứng dụng chưa được kết nối Supabase." };

  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameToInternalEmail(parsed.data.username),
    password: parsed.data.password,
  });
  if (error || !data.user) return { error: "Tên đăng nhập hoặc mật khẩu không đúng." };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active, must_change_password")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    await supabase.auth.signOut();
    return { error: "Không thể kiểm tra quyền tài khoản. Vui lòng thử lại." };
  }
  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return { error: "Tài khoản chưa được kích hoạt. Hãy liên hệ quản lý." };
  }
  if (parsed.data.expected_role && profile.role !== parsed.data.expected_role) {
    await supabase.auth.signOut();
    return { error: "Tài khoản không có quyền truy cập khu vực này." };
  }

  if (profile.must_change_password) redirect("/change-password");
  redirect(profile.role === "manager" ? "/manager" : "/driver");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error("Không thể đăng xuất. Hãy thử lại.");
  }
  redirect("/");
}

export async function changePasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = z
    .object({
      password: z.string().min(12, "Mật khẩu mới cần ít nhất 12 ký tự.").max(128),
      confirmation: z.string().min(1),
    })
    .safeParse({
      password: formData.get("password"),
      confirmation: formData.get("confirmation"),
    });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Mật khẩu chưa hợp lệ." };
  if (parsed.data.password !== parsed.data.confirmation) {
    return { error: "Mật khẩu nhập lại không khớp." };
  }

  const current = await getCurrentProfile();
  if (!current) redirect("/login");
  if (!current.profile.is_active) redirect("/login?status=inactive");

  const { error: passwordError } = await current.supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (passwordError) return { error: "Không thể đổi mật khẩu. Hãy thử lại." };

  const { error: profileError } = await current.supabase.rpc("mark_password_changed");
  if (profileError) {
    return { error: "Mật khẩu đã đổi nhưng chưa cập nhật được trạng thái tài khoản. Hãy thử lại." };
  }

  revalidatePath("/", "layout");
  redirect(current.profile.role === "manager" ? "/manager" : "/driver");
}

export async function createVehicleAction(formData: FormData) {
  const { supabase } = await requireRole("manager");
  const parsed = z
    .object({
      plate: z.string().trim().min(4).max(20),
      name: z.string().trim().max(100),
      vehicle_type: z.string().trim().max(80),
      status: z.enum(["unknown", "active", "maintenance", "inactive"]),
      odometer_km: z.string(),
    })
    .safeParse({
      plate: formData.get("plate"),
      name: formData.get("name") ?? "",
      vehicle_type: formData.get("vehicle_type") ?? "",
      status: formData.get("status"),
      odometer_km: formData.get("odometer_km") ?? "",
    });

  if (!parsed.success) redirect("/manager?notice=invalid-vehicle");
  const plate = parsed.data.plate.replace(/[\s-]/g, "").toUpperCase();
  const odometer = parsed.data.odometer_km
    ? Number(parsed.data.odometer_km)
    : null;
  if (odometer !== null && (!Number.isSafeInteger(odometer) || odometer < 0)) {
    redirect("/manager?notice=invalid-vehicle");
  }

  const { error } = await supabase.from("vehicles").insert({
    plate,
    name: parsed.data.name || null,
    vehicle_type: parsed.data.vehicle_type || null,
    status: parsed.data.status,
    odometer_km: odometer,
  });
  if (error) redirect(error.code === "23505" ? "/manager?notice=duplicate-plate" : "/manager?notice=save-failed");

  revalidatePath("/manager");
  redirect("/manager?notice=vehicle-saved");
}

export async function assignVehicleAction(formData: FormData) {
  const { supabase } = await requireRole("manager");
  const parsed = z
    .object({
      vehicle_id: z.string().uuid(),
      driver_id: z.union([z.literal(""), z.string().uuid()]),
    })
    .safeParse({
      vehicle_id: formData.get("vehicle_id"),
      driver_id: formData.get("driver_id"),
    });
  if (!parsed.success) redirect("/manager?notice=invalid-assignment");

  const { error } = await supabase.rpc("assign_vehicle", {
    p_vehicle_id: parsed.data.vehicle_id,
    p_driver_id: parsed.data.driver_id || null,
  });
  if (error) redirect("/manager?notice=assignment-failed");

  revalidatePath("/manager");
  revalidatePath("/driver");
  redirect("/manager?notice=assignment-saved");
}

export async function createDriverAction(formData: FormData) {
  await requireRole("manager");
  const parsed = z
    .object({
      full_name: z.string().trim().min(1).max(100),
      username: usernameSchema,
      temporary_password: z.string().min(12).max(128),
    })
    .safeParse({
      full_name: formData.get("full_name"),
      username: formData.get("username"),
      temporary_password: formData.get("temporary_password"),
    });
  if (!parsed.success) redirect("/manager?notice=invalid-driver");

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: usernameToInternalEmail(parsed.data.username),
    password: parsed.data.temporary_password,
    email_confirm: true,
    user_metadata: {
      username: parsed.data.username,
      full_name: parsed.data.full_name,
    },
  });

  if (error || !data.user) redirect("/manager?notice=account-create-failed");

  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: data.user.id,
      username: parsed.data.username,
      full_name: parsed.data.full_name,
      role: "driver",
      is_active: true,
      must_change_password: true,
    },
    { onConflict: "id" },
  );

  if (profileError) {
    const { error: cleanupError } = await admin.auth.admin.deleteUser(data.user.id);
    if (cleanupError) redirect("/manager?notice=account-cleanup-failed");
    redirect("/manager?notice=account-create-failed");
  }

  revalidatePath("/manager");
  redirect("/manager?notice=driver-saved");
}

export async function createExpenseAction(formData: FormData) {
  const { supabase, profile } = await requireSignedInProfile();
  const parsed = z
    .object({
      vehicle_id: z.string().uuid(),
      category: z.enum([
        "fuel",
        "charge",
        "battery_rental",
        "maintenance",
        "parts",
        "insurance",
        "inspection",
        "road_fee",
        "other",
      ]),
      expense_date: z.iso.date(),
      amount_vnd: z.string().regex(/^\d{1,12}$/),
      odometer_km: z.string(),
      due_date: z.union([z.literal(""), z.iso.date()]),
      description: z.string().trim().max(1000),
    })
    .safeParse({
      vehicle_id: formData.get("vehicle_id"),
      category: formData.get("category"),
      expense_date: formData.get("expense_date"),
      amount_vnd: formData.get("amount_vnd"),
      odometer_km: formData.get("odometer_km") ?? "",
      due_date: formData.get("due_date") ?? "",
      description: formData.get("description") ?? "",
    });

  if (!parsed.success) {
    redirect(profile.role === "manager" ? "/manager?notice=invalid-expense" : "/driver?notice=invalid-expense");
  }

  const amount = Number(parsed.data.amount_vnd);
  const odometer = parsed.data.odometer_km
    ? Number(parsed.data.odometer_km)
    : null;
  if (
    !Number.isSafeInteger(amount) ||
    (odometer !== null && (!Number.isSafeInteger(odometer) || odometer < 0))
  ) {
    redirect(profile.role === "manager" ? "/manager?notice=invalid-expense" : "/driver?notice=invalid-expense");
  }

  const { error } = await supabase.from("vehicle_expenses").insert({
    vehicle_id: parsed.data.vehicle_id,
    created_by: profile.id,
    category: parsed.data.category,
    expense_date: parsed.data.expense_date,
    amount_vnd: amount,
    odometer_km: odometer,
    due_date: parsed.data.due_date || null,
    description: parsed.data.description,
  });

  const path = profile.role === "manager" ? "/manager" : "/driver";
  if (error) redirect(`${path}?notice=expense-failed`);

  revalidatePath(path);
  redirect(`${path}?notice=expense-saved`);
}
