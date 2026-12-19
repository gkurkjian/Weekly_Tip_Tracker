// Limits password guessing. SERVER ONLY.
//
// Wrong passwords are counted per internet address and per login page in the
// login_failures table (see db/schema.sql), because on Vercel the app runs on
// many short-lived servers that don't share memory. After MAX_FAILURES wrong
// tries in WINDOW_MINUTES, that address must wait before trying again.
// Addresses are stored hashed, never as plain text.
//
// If the database can't be reached the check is skipped, so a database
// problem never locks you out (the 1 second wait on wrong passwords remains).

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db, isDbConfigured } from "./db";

export const MAX_FAILURES = 5;
export const WINDOW_MINUTES = 15;

// Vercel sets x-real-ip / x-forwarded-for itself, so visitors can't fake them there.
async function clientKey(role) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const secret = process.env.SESSION_SECRET ?? "";
  return createHash("sha256").update(`${secret}:${role}:${ip}`).digest("hex").slice(0, 32);
}

export async function isLockedOut(role) {
  if (!isDbConfigured()) return false;
  try {
    const key = await clientKey(role);
    const rows = await db()`
      SELECT count(*)::int AS n FROM login_failures
      WHERE key = ${key} AND at > now() - make_interval(mins => ${WINDOW_MINUTES})`;
    return rows[0].n >= MAX_FAILURES;
  } catch (error) {
    console.error("isLockedOut failed:", error);
    return false;
  }
}

export async function recordFailure(role) {
  if (!isDbConfigured()) return;
  try {
    const key = await clientKey(role);
    await db()`INSERT INTO login_failures (key) VALUES (${key})`;
    await db()`DELETE FROM login_failures WHERE at < now() - interval '1 day'`; // tidy up old rows
  } catch (error) {
    console.error("recordFailure failed:", error);
  }
}

export async function clearFailures(role) {
  if (!isDbConfigured()) return;
  try {
    const key = await clientKey(role);
    await db()`DELETE FROM login_failures WHERE key = ${key}`;
  } catch (error) {
    console.error("clearFailures failed:", error);
  }
}
