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
  DuplicateDriverNameError,
  DuplicatePlateError,
  FleetDataConflictError,
  FleetDriverAlreadyAssignedError,
  FleetDriverNotFoundError,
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
  redirect("/mobile");
}

function revalidateFleetPages() {
  revalidatePath("/", "page");
  revalidatePath("/manager", "page");
}

function handleFleetMutationError(error: unknown): never {
  if (error instanceof DuplicatePlateError) {
    redirect("/manager?notice=duplicate-plate");
  }
  if (error instanceof DuplicateDriverNameError) {
    redirect("/manager?notice=duplicate-driver");
  }
  if (error instanceof FleetDataConflictError) {
    redirect("/manager?notice=data-conflict");
  }
  if (error instanceof FleetRecordNotFoundError) {
    redirect("/manager?notice=vehicle-not-found");
  }
  if (error instanceof FleetDriverNotFoundError) {
    redirect("/manager?notice=driver-not-found");
  }
  if (error instanceof FleetDriverAlreadyAssignedError) {
    redirect("/manager?notice=driver-already-assigned");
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

export async function updateVehicleAction(formData: FormData) {
  await requireAdmin();
  const parsed = z
    .object({
      vehicle_id: z.string().min(1).max(100),
      plate: z.string().trim().min(4).max(20),
      name: z.string().trim().max(100),
      vehicle_type: z.string().trim().max(80),
      status: z.enum(["unknown", "active", "maintenance", "inactive"]),
      odometer_km: z.string(),
    })
    .safeParse({
      vehicle_id: formData.get("vehicle_id"),
      plate: formData.get("plate"),
      name: formData.get("name") ?? "",
      vehicle_type: formData.get("vehicle_type") ?? "",
      status: formData.get("status"),
      odometer_km: formData.get("odometer_km") ?? "",
    });

  if (!parsed.success) redirect("/manager?notice=invalid-vehicle");
  const plate = parsed.data.plate.replace(/[\s-]/g, "").toUpperCase();
  const odometer = parsed.data.odometer_km ? Number(parsed.data.odometer_km) : null;
  if (
    plate.length < 4 ||
    plate.length > 20 ||
    (odometer !== null && (!Number.isSafeInteger(odometer) || odometer < 0))
  ) {
    redirect("/manager?notice=invalid-vehicle");
  }

  await updateFleetData((current) => {
    if (!current.vehicles.some((vehicle) => vehicle.id === parsed.data.vehicle_id)) {
      throw new FleetRecordNotFoundError();
    }
    if (
      current.vehicles.some(
        (vehicle) => vehicle.id !== parsed.data.vehicle_id && vehicle.plate === plate,
      )
    ) {
      throw new DuplicatePlateError();
    }

    return {
      ...current,
      vehicles: current.vehicles
        .map((vehicle) =>
          vehicle.id === parsed.data.vehicle_id
            ? {
                ...vehicle,
                plate,
                name: parsed.data.name || null,
                vehicle_type: parsed.data.vehicle_type || null,
                status: parsed.data.status,
                odometer_km: odometer,
              }
            : vehicle,
        )
        .sort((left, right) => left.plate.localeCompare(right.plate)),
    };
  }).catch(handleFleetMutationError);

  revalidateFleetPages();
  redirect("/manager?notice=vehicle-updated");
}

export async function deleteVehicleAction(formData: FormData) {
  await requireAdmin();
  const vehicleId = z.string().min(1).max(100).safeParse(formData.get("vehicle_id"));
  if (!vehicleId.success) redirect("/manager?notice=vehicle-not-found");

  await updateFleetData((current) => {
    if (!current.vehicles.some((vehicle) => vehicle.id === vehicleId.data)) {
      throw new FleetRecordNotFoundError();
    }
    return {
      ...current,
      vehicles: current.vehicles.filter((vehicle) => vehicle.id !== vehicleId.data),
      assignments: current.assignments.filter(
        (assignment) => assignment.vehicle_id !== vehicleId.data,
      ),
      expenses: current.expenses.filter((expense) => expense.vehicle_id !== vehicleId.data),
    };
  }).catch(handleFleetMutationError);

  revalidateFleetPages();
  redirect("/manager?notice=vehicle-deleted");
}

export async function createDriverAction(formData: FormData) {
  await requireAdmin();
  const parsed = z
    .object({ name: z.string().trim().min(2).max(100) })
    .safeParse({ name: formData.get("name") });
  if (!parsed.success) redirect("/manager?notice=invalid-driver");

  try {
    await updateFleetData((current) => {
      const nameKey = parsed.data.name.toLocaleLowerCase("vi-VN");
      if (
        current.drivers.some(
          (driver) =>
            driver.status === "active" &&
            driver.name.toLocaleLowerCase("vi-VN") === nameKey,
        )
      ) {
        throw new DuplicateDriverNameError();
      }

      return {
        ...current,
        drivers: [
          ...current.drivers,
          { id: randomUUID(), name: parsed.data.name, status: "active" },
        ],
      };
    });
  } catch (error) {
    handleFleetMutationError(error);
  }

  revalidateFleetPages();
  redirect("/manager?notice=driver-saved");
}

export async function updateDriverAction(formData: FormData) {
  await requireAdmin();
  const parsed = z
    .object({
      driver_id: z.string().min(1).max(100),
      name: z.string().trim().min(2).max(100),
      status: z.enum(["active", "inactive"]),
    })
    .safeParse({
      driver_id: formData.get("driver_id"),
      name: formData.get("name"),
      status: formData.get("status"),
    });
  if (!parsed.success) redirect("/manager?notice=invalid-driver");

  try {
    await updateFleetData((current) => {
      const driver = current.drivers.find((item) => item.id === parsed.data.driver_id);
      if (!driver) throw new FleetDriverNotFoundError();

      const nameKey = parsed.data.name.toLocaleLowerCase("vi-VN");
      if (
        parsed.data.status === "active" &&
        current.drivers.some(
          (item) =>
            item.id !== driver.id &&
            item.status === "active" &&
            item.name.toLocaleLowerCase("vi-VN") === nameKey,
        )
      ) {
        throw new DuplicateDriverNameError();
      }

      if (driver.name === parsed.data.name && driver.status === parsed.data.status) {
        return current;
      }

      const now = new Date().toISOString();
      return {
        ...current,
        drivers: current.drivers.map((item) =>
          item.id === driver.id
            ? { ...item, name: parsed.data.name, status: parsed.data.status }
            : item,
        ),
        assignments: current.assignments.map((assignment) => {
          if (assignment.driver_id !== driver.id || assignment.ended_at !== null) {
            return assignment;
          }
          return parsed.data.status === "inactive"
            ? { ...assignment, ended_at: now }
            : { ...assignment, driver_name: parsed.data.name };
        }),
      };
    });
  } catch (error) {
    handleFleetMutationError(error);
  }

  revalidateFleetPages();
  redirect("/manager?notice=driver-updated");
}

export async function deleteDriverAction(formData: FormData) {
  await requireAdmin();
  const driverId = z.string().min(1).max(100).safeParse(formData.get("driver_id"));
  if (!driverId.success) redirect("/manager?notice=driver-not-found");

  await updateFleetData((current) => {
    if (!current.drivers.some((driver) => driver.id === driverId.data)) {
      throw new FleetDriverNotFoundError();
    }
    return {
      ...current,
      drivers: current.drivers.filter((driver) => driver.id !== driverId.data),
      assignments: current.assignments.filter(
        (assignment) => assignment.driver_id !== driverId.data,
      ),
    };
  }).catch(handleFleetMutationError);

  revalidateFleetPages();
  redirect("/manager?notice=driver-deleted");
}

export async function assignVehicleAction(formData: FormData) {
  await requireAdmin();
  const parsed = z
    .object({
      vehicle_id: z.string().min(1).max(100),
      driver_id: z.string().max(100),
      note: z.string().trim().max(1000),
    })
    .safeParse({
      vehicle_id: formData.get("vehicle_id"),
      driver_id: formData.get("driver_id") ?? "",
      note: formData.get("note") ?? "",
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
      const driver = parsed.data.driver_id
        ? current.drivers.find(
            (item) =>
              item.id === parsed.data.driver_id && item.status === "active",
          )
        : undefined;
      if (parsed.data.driver_id && !driver) throw new FleetDriverNotFoundError();
      if (
        active?.driver_id === (driver?.id ?? null) &&
        (active.note ?? "") === parsed.data.note
      ) {
        return current;
      }
      if (active?.driver_id === (driver?.id ?? null)) {
        return {
          ...current,
          assignments: current.assignments.map((assignment) =>
            assignment.id === active.id
              ? { ...assignment, note: parsed.data.note || null }
              : assignment,
          ),
        };
      }
      if (
        driver &&
        current.assignments.some(
          (assignment) =>
            assignment.driver_id === driver.id &&
            assignment.ended_at === null &&
            assignment.vehicle_id !== parsed.data.vehicle_id,
        )
      ) {
        throw new FleetDriverAlreadyAssignedError();
      }
      if (!active && !driver) return current;

      const now = new Date().toISOString();
      const assignments = current.assignments.map((assignment) =>
        assignment.id === active?.id ? { ...assignment, ended_at: now } : assignment,
      );
      if (driver) {
        assignments.unshift({
          id: randomUUID(),
          vehicle_id: parsed.data.vehicle_id,
          driver_id: driver.id,
          driver_name: driver.name,
          started_at: now,
          ended_at: null,
          note: parsed.data.note || null,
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

export async function updateExpenseAction(formData: FormData) {
  await requireAdmin();
  const parsed = z
    .object({
      expense_id: z.string().min(1).max(100),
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
      description: z.string().trim().max(1000),
    })
    .safeParse({
      expense_id: formData.get("expense_id"),
      category: formData.get("category"),
      expense_date: formData.get("expense_date"),
      amount_vnd: formData.get("amount_vnd"),
      description: formData.get("description") ?? "",
    });
  if (!parsed.success) redirect("/manager?notice=invalid-expense");
  const amount = Number(parsed.data.amount_vnd);
  if (!Number.isSafeInteger(amount)) redirect("/manager?notice=invalid-expense");

  await updateFleetData((current) => ({
    ...current,
    expenses: current.expenses.map((expense) =>
      expense.id === parsed.data.expense_id
        ? {
            ...expense,
            category: parsed.data.category,
            expense_date: parsed.data.expense_date,
            amount_vnd: amount,
            description: parsed.data.description,
          }
        : expense,
    ),
  }));

  revalidateFleetPages();
  redirect("/manager?notice=expense-updated");
}

export async function deleteExpenseAction(formData: FormData) {
  await requireAdmin();
  const expenseId = z.string().min(1).max(100).safeParse(formData.get("expense_id"));
  if (!expenseId.success) redirect("/manager?notice=invalid-expense");

  await updateFleetData((current) => ({
    ...current,
    expenses: current.expenses.filter((expense) => expense.id !== expenseId.data),
  }));

  revalidateFleetPages();
  redirect("/manager?notice=expense-deleted");
}

export async function deleteAssignmentAction(formData: FormData) {
  await requireAdmin();
  const assignmentId = z.string().min(1).max(100).safeParse(formData.get("assignment_id"));
  if (!assignmentId.success) redirect("/manager?notice=assignment-not-found");

  await updateFleetData((current) => ({
    ...current,
    assignments: current.assignments.filter(
      (assignment) => assignment.id !== assignmentId.data,
    ),
  }));

  revalidateFleetPages();
  redirect("/manager?notice=assignment-deleted");
}
