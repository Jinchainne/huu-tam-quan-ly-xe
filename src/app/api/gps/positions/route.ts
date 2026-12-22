import { get, list, put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";

const positionsPath = "fleet/gps-positions.json";

type Position = {
  device_id: string;
  latitude: number;
  longitude: number;
  speed: number;
  bearing: number;
  accuracy: number;
  battery: number;
  timestamp: string;
};

async function readPositions(): Promise<{ positions: Position[]; etag: string | null }> {
  const { blobs } = await list({ prefix: positionsPath, limit: 1 });
  const existing = blobs.find((blob) => blob.pathname === positionsPath);
  if (!existing) return { positions: [], etag: null };
  const result = await get(existing.url, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) {
    return { positions: [], etag: existing.etag };
  }
  try {
    const parsed = JSON.parse(await new Response(result.stream).text()) as { positions?: Position[] };
    return { positions: Array.isArray(parsed.positions) ? parsed.positions : [], etag: existing.etag };
  } catch {
    return { positions: [], etag: existing.etag };
  }
}

export async function GET() {
  const { positions } = await readPositions();
  return NextResponse.json({ positions });
}

export async function POST(request: NextRequest) {
  const configuredToken = process.env.GPS_INGEST_TOKEN;
  if (!configuredToken) {
    return NextResponse.json({ error: "GPS_INGEST_TOKEN chưa được cấu hình." }, { status: 503 });
  }
  const authorization = request.headers.get("authorization");
  const bearer = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!bearer || bearer !== configuredToken) {
    return NextResponse.json({ error: "Không có quyền gửi định vị." }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as {
    device_id?: unknown;
    latitude?: unknown;
    longitude?: unknown;
    speed?: unknown;
    bearing?: unknown;
    accuracy?: unknown;
    battery?: unknown;
  } | null;
  if (!body) return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });

  const deviceId = typeof body.device_id === "string" ? body.device_id.trim() : "";
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  if (!deviceId || !Number.isFinite(latitude) || !Number.isFinite(longitude)
      || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ error: "Thiếu mã thiết bị hoặc tọa độ." }, { status: 400 });
  }

  const position: Position = {
    device_id: deviceId,
    latitude,
    longitude,
    speed: Number(body.speed) || 0,
    bearing: Number(body.bearing) || 0,
    accuracy: Number(body.accuracy) || 0,
    battery: Number(body.battery) || 0,
    timestamp: new Date().toISOString(),
  };
  const snapshot = await readPositions();
  const positions = [
    position,
    ...snapshot.positions.filter((item) => item.device_id !== deviceId),
  ].slice(0, 500);

  await put(positionsPath, JSON.stringify({ positions }), {
    access: "private",
    contentType: "application/json",
    cacheControlMaxAge: 5,
    allowOverwrite: snapshot.etag !== null,
  });
  return NextResponse.json({ ok: true });
}
