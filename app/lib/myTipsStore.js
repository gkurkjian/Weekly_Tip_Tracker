// Tips saved in this browser (localStorage) until a database is added.
//
// Shape, one entry per server so a multi-server view can share this store:
//   { me: { "2026-12-07": "142.50", ... }, s2: { ... } }
// A missing day means that server didn't work.
//
// Components read it with useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
// and pick their server with getServerTips(allTips, serverId).

import { AMOUNT_PATTERN } from "./money";

const STORAGE_KEY = "weeklyTips.tips.v2";
const OLD_STORAGE_KEY = "weeklyTips.myTips.v1"; // v1 was { "2026-12-07": "142.50" } for one person
export const DEFAULT_SERVER_ID = "me";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const EMPTY = Object.freeze({});

let tips = null; // in-memory copy; null = not loaded yet
const listeners = new Set();

// Keep only well-formed { "YYYY-MM-DD": "12.50" } entries.
function cleanDays(raw) {
  const days = {};
  if (raw && typeof raw === "object") {
    for (const [day, value] of Object.entries(raw)) {
      if (DATE_KEY.test(day) && typeof value === "string" && value !== "" && AMOUNT_PATTERN.test(value)) {
        days[day] = value;
      }
    }
  }
  return days;
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function save(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    // Storage full or blocked (e.g. private mode): keep working in memory.
    return false;
  }
}

function load() {
  if (tips !== null) return tips;

  const saved = readJson(STORAGE_KEY);
  if (saved && typeof saved === "object") {
    tips = {};
    for (const [serverId, days] of Object.entries(saved)) {
      tips[serverId] = cleanDays(days);
    }
    return tips;
  }

  // First run after the v2 change: move the old single-person tips under "me".
  const old = readJson(OLD_STORAGE_KEY);
  tips = old ? { [DEFAULT_SERVER_ID]: cleanDays(old) } : {};
  if (old && save(tips)) {
    try {
      localStorage.removeItem(OLD_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return tips;
}

export function subscribe(listener) {
  listeners.add(listener);
  // Keep other open tabs in sync.
  const onStorage = (e) => {
    if (e.key === STORAGE_KEY) {
      tips = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getSnapshot() {
  return load();
}

// Nothing is saved on the server, so the server render shows a loading state.
export function getServerSnapshot() {
  return null;
}

// One server's days: { "2026-12-07": "142.50", ... }.
export function getServerTips(allTips, serverId) {
  return allTips?.[serverId] ?? EMPTY;
}

// Pass "" to clear a day.
export function setTip(serverId, dayKey, value) {
  const current = load();
  const days = { ...(current[serverId] ?? {}) };
  if (value === "") delete days[dayKey];
  else days[dayKey] = value;

  tips = { ...current, [serverId]: days };
  save(tips);
  listeners.forEach((listener) => listener());
}
