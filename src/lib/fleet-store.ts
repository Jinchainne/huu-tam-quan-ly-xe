import "server-only";

import {
  BlobPreconditionFailedError,
  get,
  list,
  put,
} from "@vercel/blob";
import { z } from "zod";
import type { FleetData } from "./fleet-types";

const fleetPath = "fleet/fleet-data.json";

const vehicleSchema = z.object({
  id: z.string().min(1),
  plate: z.string().min(4).max(20),
  name: z.string().nullable(),
  vehicle_type: z.string().nullable(),
  status: z.enum(["unknown", "active", "maintenance", "inactive"]),
  odometer_km: z.number().int().nonnegative().nullable(),
});

const assignmentSchema = z.object({
  id: z.string().min(1),
  vehicle_id: z.string().min(1),
  driver_name: z.string().min(1).max(100),
  started_at: z.iso.datetime(),
  ended_at: z.iso.datetime().nullable(),
  note: z.string().max(1000).nullable(),
});

const expenseSchema = z.object({
  id: z.string().min(1),
  vehicle_id: z.string().min(1),
  created_by_name: z.string().min(1).max(100),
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
  amount_vnd: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  odometer_km: z.number().int().nonnegative().nullable(),
  description: z.string().max(1000),
  due_date: z.iso.date().nullable(),
  created_at: z.iso.datetime(),
});

const fleetDataSchema = z.object({
  vehicles: z.array(vehicleSchema),
  assignments: z.array(assignmentSchema),
  expenses: z.array(expenseSchema),
});

const initialPlates = ["77H25497", "81H08417", "81H07551", "81H05349", "50H05138"];

function createInitialFleetData(): FleetData {
  return {
    vehicles: initialPlates.map((plate) => ({
      id: plate,
      plate,
      name: null,
      vehicle_type: null,
      status: "unknown",
      odometer_km: null,
    })),
    assignments: [],
    expenses: [],
  };
}

export function isFleetStorageConfigured() {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN),
  );
}

async function readSnapshot() {
  const { blobs } = await list({ prefix: fleetPath, limit: 1 });
  const existing = blobs.find((blob) => blob.pathname === fleetPath);
  if (!existing) return { data: createInitialFleetData(), etag: null };

  const result = await get(existing.url, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) {
    throw new Error("Không thể đọc dữ liệu đội xe từ Vercel Blob.");
  }

  let contents: unknown;
  try {
    contents = JSON.parse(await new Response(result.stream).text());
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("Tệp dữ liệu đội xe trên Vercel Blob không phải JSON hợp lệ.", {
        cause: error,
      });
    }
    throw error;
  }

  const parsed = fleetDataSchema.safeParse(contents);
  if (!parsed.success) {
    throw new Error("Tệp dữ liệu đội xe trên Vercel Blob không đúng cấu trúc.");
  }

  return { data: parsed.data, etag: existing.etag };
}

export async function getFleetData() {
  return (await readSnapshot()).data;
}

export class FleetDataConflictError extends Error {
  constructor() {
    super("Dữ liệu vừa được cập nhật ở một phiên khác. Hãy tải lại trang rồi thử lại.");
    this.name = "FleetDataConflictError";
  }
}

export class DuplicatePlateError extends Error {
  constructor() {
    super("Biển số này đã có trong danh sách.");
    this.name = "DuplicatePlateError";
  }
}

export class FleetRecordNotFoundError extends Error {
  constructor() {
    super("Không tìm thấy phương tiện cần cập nhật.");
    this.name = "FleetRecordNotFoundError";
  }
}

export async function updateFleetData(
  update: (current: FleetData) => FleetData,
) {
  const snapshot = await readSnapshot();
  const next = fleetDataSchema.parse(update(snapshot.data));

  try {
    await put(fleetPath, JSON.stringify(next), {
      access: "private",
      contentType: "application/json",
      cacheControlMaxAge: 60,
      allowOverwrite: snapshot.etag !== null,
      ...(snapshot.etag ? { ifMatch: snapshot.etag } : {}),
    });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) {
      throw new FleetDataConflictError();
    }
    throw error;
  }
}
