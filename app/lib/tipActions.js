"use server";

// What the screens may ask the server to do with tips. Every call checks the
// password cookie again, because anyone can call these directly.
//   manager (/)  -> read the last few weeks, save a day, copy old browser tips
//   me      (/me) -> read everything (view only)

import { cookies } from "next/headers";
import { AMOUNT_PATTERN, parseAmount } from "./money";
import { ROLES, isRole, isValidSession } from "./session";
import { addMissingTips, databaseTag, isDbConfigured, readTips, writeTip } from "./tipsDb";

const SERVER_ID = "me"; // only your tips for now

// The manager screen goes back 4 weeks (to the Monday 4 weeks before this
// week's), which is at most 34 days. A day either side covers time zones.
const MANAGER_EDIT_DAYS_BACK = 35;
const MANAGER_READ_DAYS_BACK = 42;
const MAX_COPY_DAYS = 5000;
const MAX_AMOUNT = 99_999_999.99; // what the database column holds

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

const NO_DB = {
  ok: false,
  reason: "no-db",
  message: "The database isn't connected yet. Add DATABASE_URL to .env.local, then restart the app.",
};
const LOCKED = { ok: false, reason: "locked" };
const FAILED = { ok: false, reason: "error", message: "Couldn't reach the database. Check the internet connection." };

async function hasSession(role) {
  if (!isRole(role)) return false;
  const cookieStore = await cookies();
  return isValidSession(role, cookieStore.get(ROLES[role].cookie)?.value);
}

function isRealDay(day) {
  if (typeof day !== "string" || !DATE_KEY.test(day)) return false;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}

// Today (UTC) moved by n days, as "YYYY-MM-DD".
function dayFromToday(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// "12.5" -> 12.5, "" or "." -> null (day off), anything else -> undefined (refused).
function cleanAmount(value) {
  if (typeof value !== "string" || value.length > 14 || !AMOUNT_PATTERN.test(value)) return undefined;
  const n = parseAmount(value);
  if (n === null || value === ".") return null;
  return n <= MAX_AMOUNT ? n : undefined;
}

export async function loadTips(role) {
  if (!(await hasSession(role))) return LOCKED;
  if (!isDbConfigured()) return NO_DB;
  try {
    const fromDay = role === "manager" ? dayFromToday(-MANAGER_READ_DAYS_BACK) : null;
    return { ok: true, tips: await readTips(SERVER_ID, fromDay), dbTag: databaseTag() };
  } catch (error) {
    console.error("loadTips failed:", error);
    return FAILED;
  }
}

// value: "" clears the day.
export async function saveTip(day, value) {
  if (!(await hasSession("manager"))) return LOCKED;
  if (!isDbConfigured()) return NO_DB;

  const amount = cleanAmount(value);
  const inRange = isRealDay(day) && day >= dayFromToday(-MANAGER_EDIT_DAYS_BACK) && day <= dayFromToday(1);
  if (!inRange || amount === undefined) {
    return { ok: false, reason: "refused", message: "That day or amount can't be saved." };
  }

  try {
    await writeTip(SERVER_ID, day, amount);
    return { ok: true };
  } catch (error) {
    console.error("saveTip failed:", error);
    return FAILED;
  }
}

// One-time copy of tips saved in this browser before the database existed.
// days: { "YYYY-MM-DD": "142.50", ... }. Days already in the database win.
export async function copyBrowserTips(days) {
  if (!(await hasSession("manager"))) return LOCKED;
  if (!isDbConfigured()) return NO_DB;
  if (!days || typeof days !== "object" || Array.isArray(days)) return { ok: true, added: 0 };

  const clean = {};
  for (const [day, value] of Object.entries(days).slice(0, MAX_COPY_DAYS)) {
    const amount = cleanAmount(value);
    if (isRealDay(day) && typeof amount === "number") clean[day] = amount;
  }

  try {
    return { ok: true, added: await addMissingTips(SERVER_ID, clean) };
  } catch (error) {
    console.error("copyBrowserTips failed:", error);
    return FAILED;
  }
}
