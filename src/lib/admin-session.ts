import "server-only";

import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const cookieName = "huutam_admin_session";
const sessionLifetimeSeconds = 8 * 60 * 60;

export function isAdminPasswordConfigured() {
  return Boolean(process.env["Phanngoctu"]);
}

export function verifyAdminPassword(candidate: string) {
  const configured = process.env["Phanngoctu"];
  if (!configured) return false;

  const candidateDigest = createHash("sha256").update(candidate).digest();
  const configuredDigest = createHash("sha256").update(configured).digest();
  return timingSafeEqual(candidateDigest, configuredDigest);
}

function createSignature(timestamp: string, password: string) {
  return createHmac("sha256", password)
    .update(`huutam-admin:${timestamp}`)
    .digest("base64url");
}

function isValidSession(value: string | undefined, password: string) {
  if (!value) return false;

  const [timestamp, signature, ...rest] = value.split(".");
  if (!timestamp || !signature || rest.length > 0) return false;

  const issuedAt = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(issuedAt) ||
    issuedAt > now + 30 ||
    now - issuedAt > sessionLifetimeSeconds
  ) {
    return false;
  }

  const expected = Buffer.from(createSignature(timestamp, password));
  const supplied = Buffer.from(signature);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export async function hasAdminSession() {
  const password = process.env["Phanngoctu"];
  if (!password) return false;

  const cookieStore = await cookies();
  return isValidSession(cookieStore.get(cookieName)?.value, password);
}

export async function createAdminSession() {
  const password = process.env["Phanngoctu"];
  if (!password) throw new Error("Chưa cấu hình biến mật khẩu quản trị trên Vercel.");

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const cookieStore = await cookies();
  cookieStore.set(cookieName, `${timestamp}.${createSignature(timestamp, password)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetimeSeconds,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

export async function requireAdmin() {
  if (!(await hasAdminSession())) redirect("/admin");
}
