"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  clearAdminSession,
  createAdminSession,
  requireAdmin,
  verifyAdminPassword,
} from "@/lib/admin-session";
import {
  DuplicatePlateError,
  FleetDataConflictError,
  FleetRecordNotFoundError,
  updateFleetData,
} from "@/lib/fleet-store";

export type FormState = { error?: string };

export async function signInAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = z
    .object({ password: z.string().min(1).max(256) })
    .safeParse({ password: formData.get("password") });

  if (!parsed.success) return { error: "Vui lòng nhập mật khẩu quản trị." };
  if (!verifyAdminPassword(parsed.data.password)) {
    return { error: "Mật khẩu không chính xác." };
  }

  await createAdminSession();
  redirect("/manager");
}

export async function signOutAction() {
  await clearAdminSession();
  redirect("/");
}

function revalidateFleetPages() {
  revalidatePath("/", "page");
  revalidatePath("/manager", "page");
}

function handleFleetMutationError(error: unknown): never {
  if (error instanceof DuplicatePlateError) {
    redirect("/manager?notice=duplicate-plate");
  }
  if (error instanceof FleetDataConflictError) {
    redirect("/manager?notice=data-conflict");
  }
  if (error instanceof FleetRecordNotFoundError) {
    redirect("/manager?notice=vehicle-not-found");
  }
  throw error;
}

export async function createVehicleAction(formData: FormData) {
  await requireAdmin();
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
  if (plate.length < 4 || plate.length > 20) {
    redirect("/manager?notice=invalid-vehicle");
  }
  const odometer = parsed.data.odometer_km
    ? Number(parsed.data.odometer_km)
    : null;
  if (odometer !== null && (!Number.isSafeInteger(odometer) || odometer < 0)) {
    redirect("/manager?notice=invalid-vehicle");
  }

  try {
    await updateFleetData((current) => {
      if (current.vehicles.some((vehicle) => vehicle.plate === plate)) {
        throw new DuplicatePlateError();
      }

      return {
        ...current,
        vehicles: [
          ...current.vehicles,
          {
            id: randomUUID(),
            plate,
            name: parsed.data.name || null,
            vehicle_type: parsed.data.vehicle_type || null,
            status: parsed.data.status,
            odometer_km: odometer,
          },
        ].sort((left, right) => left.plate.localeCompare(right.plate)),
      };
    });
  } catch (error) {
    handleFleetMutationError(error);
  }

  revalidateFleetPages();
  redirect("/manager?notice=vehicle-saved");
}

export async function assignVehicleAction(formData: FormData) {
  await requireAdmin();
  const parsed = z
    .object({
      vehicle_id: z.string().min(1).max(100),
      driver_name: z.string().trim().max(100),
    })
    .safeParse({
      vehicle_id: formData.get("vehicle_id"),
      driver_name: formData.get("driver_name") ?? "",
    });
  if (!parsed.success) redirect("/manager?notice=invalid-assignment");

  try {
    await updateFleetData((current) => {
      if (!current.vehicles.some((vehicle) => vehicle.id === parsed.data.vehicle_id)) {
        throw new FleetRecordNotFoundError();
      }

      const active = current.assignments.find(
        (assignment) =>
          assignment.vehicle_id === parsed.data.vehicle_id &&
          assignment.ended_at === null,
      );
      if (active?.driver_name === parsed.data.driver_name) return current;

      const now = new Date().toISOString();
      const assignments = current.assignments.map((assignment) =>
        assignment.id === active?.id ? { ...assignment, ended_at: now } : assignment,
      );
      if (parsed.data.driver_name) {
        assignments.unshift({
          id: randomUUID(),
          vehicle_id: parsed.data.vehicle_id,
          driver_name: parsed.data.driver_name,
          started_at: now,
          ended_at: null,
          note: null,
        });
      }

      return { ...current, assignments };
    });
  } catch (error) {
    handleFleetMutationError(error);
  }

  revalidateFleetPages();
  redirect("/manager?notice=assignment-saved");
}

export async function createExpenseAction(formData: FormData) {
  await requireAdmin();
  const parsed = z
    .object({
      vehicle_id: z.string().min(1).max(100),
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

  if (!parsed.success) redirect("/manager?notice=invalid-expense");
  const amount = Number(parsed.data.amount_vnd);
  const odometer = parsed.data.odometer_km
    ? Number(parsed.data.odometer_km)
    : null;
  if (
    !Number.isSafeInteger(amount) ||
    (odometer !== null && (!Number.isSafeInteger(odometer) || odometer < 0))
  ) {
    redirect("/manager?notice=invalid-expense");
  }

  try {
    await updateFleetData((current) => {
      if (!current.vehicles.some((vehicle) => vehicle.id === parsed.data.vehicle_id)) {
        throw new FleetRecordNotFoundError();
      }

      return {
        ...current,
        expenses: [
          {
            id: randomUUID(),
            vehicle_id: parsed.data.vehicle_id,
            created_by_name: "Quản lý",
            category: parsed.data.category,
            expense_date: parsed.data.expense_date,
            amount_vnd: amount,
            odometer_km: odometer,
            due_date: parsed.data.due_date || null,
            description: parsed.data.description,
            created_at: new Date().toISOString(),
          },
          ...current.expenses,
        ],
      };
    });
  } catch (error) {
    handleFleetMutationError(error);
  }

  revalidateFleetPages();
  redirect("/manager?notice=expense-saved");
}
