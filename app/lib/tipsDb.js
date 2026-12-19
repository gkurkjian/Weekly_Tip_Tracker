// Tips in the Neon database. SERVER ONLY: reads DATABASE_URL, so never import
// this from a "use client" file. Pages reach it through tipActions.js, which
// checks the password cookie first.
//
// Table (see db/schema.sql): tips(server_id, day, amount). No row = day off.
// Days come back as { "2026-12-07": "142.50", ... }, the same shape the screens use.

import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

let sql = null;

export function isDbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

function db() {
  if (!isDbConfigured()) throw new Error("DATABASE_URL is not set");
  sql ??= neon(process.env.DATABASE_URL);
  return sql;
}

// A short, non-secret name for the database the app points at (from its host
// name), so the browser knows whether its old tips were already copied there.
export function databaseTag() {
  try {
    const host = new URL(process.env.DATABASE_URL).hostname;
    return createHash("sha256").update(host).digest("hex").slice(0, 12);
  } catch {
    return "unknown";
  }
}

// fromDay: "YYYY-MM-DD" to only return that day and later; null for everything.
export async function readTips(serverId, fromDay = null) {
  const rows = fromDay
    ? await db()`
        SELECT to_char(day, 'YYYY-MM-DD') AS day, amount::text AS amount
        FROM tips
        WHERE server_id = ${serverId} AND day >= ${fromDay}::date`
    : await db()`
        SELECT to_char(day, 'YYYY-MM-DD') AS day, amount::text AS amount
        FROM tips
        WHERE server_id = ${serverId}`;
  return Object.fromEntries(rows.map((row) => [row.day, row.amount]));
}

// amount: a number, or null to clear the day.
export async function writeTip(serverId, day, amount) {
  if (amount === null) {
    await db()`DELETE FROM tips WHERE server_id = ${serverId} AND day = ${day}::date`;
    return;
  }
  await db()`
    INSERT INTO tips (server_id, day, amount)
    VALUES (${serverId}, ${day}::date, ${amount.toFixed(2)}::numeric)
    ON CONFLICT (server_id, day)
    DO UPDATE SET amount = EXCLUDED.amount, updated_at = now()`;
}

// Adds days that aren't in the database yet. Days already saved there are left
// alone, so running this twice is harmless. days: { "YYYY-MM-DD": number }.
export async function addMissingTips(serverId, days) {
  const entries = Object.entries(days);
  if (entries.length === 0) return 0;
  const rows = await db()`
    INSERT INTO tips (server_id, day, amount)
    SELECT ${serverId}, d::date, a::numeric
    FROM unnest(${entries.map(([d]) => d)}::text[], ${entries.map(([, a]) => a.toFixed(2))}::text[]) AS t(d, a)
    ON CONFLICT (server_id, day) DO NOTHING
    RETURNING day`;
  return rows.length;
}
