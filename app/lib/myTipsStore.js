// Tips for the screens, saved in the Neon database through tipActions.js.
//
// useTips(role) gives a component { status, tips, message, saveStatus, setTip, saveNow, retry }:
//   status:     "loading" | "ready" | "error" (message says why)
//   tips:       { "2026-12-07": "142.50", ... }; a missing day means a day off
//   saveStatus: "idle" | "saving" | "saved" | "error" (manager screen only)
//   setTip(day, value): shows the change right away and saves it shortly after ("" clears the day)
//   saveNow():  saves anything still waiting (called when leaving a field)
//   retry():    loads the tips again after status "error" (the Try again button)
//
// Before the database, tips were kept in this browser (localStorage). The first
// time the manager screen opens with a database, those tips are copied into it
// once. The browser copy is left in place as a backup.

import { useSyncExternalStore } from "react";
import { parseAmount } from "./money";
import { copyBrowserTips, loadTips, saveTip } from "./tipActions";

export const DEFAULT_SERVER_ID = "me";

const SAVE_DELAY_MS = 600; // wait for a short pause in typing before saving
const RETRY_DELAY_MS = 5000;

const BROWSER_KEY = "weeklyTips.tips.v2"; // { me: { "2026-12-07": "142.50" } }
const OLD_BROWSER_KEY = "weeklyTips.myTips.v1"; // { "2026-12-07": "142.50" }
const COPIED_KEY = "weeklyTips.copiedToDatabase"; // which database the browser tips went to

const CONNECTION_LOST = {
  ok: false,
  reason: "error",
  message: "Couldn't reach the app. Check the internet connection.",
};
const SERVER_STATE = Object.freeze({ status: "loading", tips: {}, message: "", saveStatus: "idle" });

// The proxy sends people with an expired password back to the login page.
const goToLogin = () => window.location.reload();

function readBrowserTips() {
  try {
    const saved = JSON.parse(localStorage.getItem(BROWSER_KEY) ?? "null");
    const old = JSON.parse(localStorage.getItem(OLD_BROWSER_KEY) ?? "null");
    return { ...(old ?? {}), ...(saved?.[DEFAULT_SERVER_ID] ?? {}) };
  } catch {
    return {};
  }
}

function createStore(role) {
  let state = { status: "loading", tips: {}, message: "", saveStatus: "idle" };
  let started = false;
  const listeners = new Set();
  const pending = new Map(); // day -> value not saved yet
  let timer = null;
  let flushing = false;

  function update(patch) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  }

  function start() {
    window.addEventListener("beforeunload", (e) => {
      if (pending.size > 0 || flushing) e.preventDefault(); // "Leave site? Changes may not be saved."
    });
    load();
  }

  async function load() {
    const result = await loadTips(role).catch(() => CONNECTION_LOST);
    if (!result.ok) {
      if (result.reason === "locked") return goToLogin();
      return update({ status: "error", message: result.message });
    }
    update({ status: "ready", tips: result.tips });
    if (role === "manager") copyOldBrowserTips(result.dbTag);
  }

  async function copyOldBrowserTips(dbTag) {
    try {
      if (localStorage.getItem(COPIED_KEY) === dbTag) return;
    } catch {
      return; // browser storage blocked: nothing to copy
    }
    const days = readBrowserTips();
    if (Object.keys(days).length === 0) return;

    const result = await copyBrowserTips(days).catch(() => null);
    if (!result?.ok) return; // tried again next time the screen opens
    try {
      localStorage.setItem(COPIED_KEY, dbTag);
    } catch {
      // ignore
    }

    // Show copied days that the screen doesn't have yet (the database kept its own where both had one).
    const added = {};
    for (const [day, value] of Object.entries(days)) {
      const n = parseAmount(value);
      if (n !== null && !(day in state.tips) && !pending.has(day)) added[day] = n.toFixed(2);
    }
    if (Object.keys(added).length > 0) update({ tips: { ...added, ...state.tips } });
  }

  async function flush() {
    clearTimeout(timer);
    timer = null;
    if (flushing || pending.size === 0) return;

    flushing = true;
    update({ saveStatus: "saving" });
    let problem = null;
    while (pending.size > 0) {
      const [day, value] = pending.entries().next().value;
      pending.delete(day);
      const result = await saveTip(day, value).catch(() => CONNECTION_LOST);
      if (result.ok) continue;
      if (result.reason === "locked") {
        flushing = false;
        return goToLogin();
      }
      problem = result;
      if (result.reason === "refused") continue; // can't ever be saved: drop it
      if (!pending.has(day)) pending.set(day, value); // keep it for the retry
      break;
    }
    flushing = false;

    if (pending.size > 0) {
      update({ saveStatus: "error", message: problem.message });
      timer = setTimeout(flush, RETRY_DELAY_MS);
    } else if (problem) {
      update({ saveStatus: "error", message: problem.message });
    } else {
      update({ saveStatus: "saved", message: "" });
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (!started) {
        started = true;
        start();
      }
      return () => listeners.delete(listener);
    },
    getSnapshot: () => state,
    setTip(day, value) {
      const tips = { ...state.tips };
      if (value === "") delete tips[day];
      else tips[day] = value;
      update({ tips });

      pending.set(day, value);
      clearTimeout(timer);
      timer = setTimeout(flush, SAVE_DELAY_MS);
    },
    saveNow: flush,
    retry() {
      if (state.status !== "error") return;
      update({ status: "loading", message: "" });
      load();
    },
  };
}

const stores = new Map(); // one per role ("manager" or "me")

function getStore(role) {
  if (!stores.has(role)) stores.set(role, createStore(role));
  return stores.get(role);
}

export function useTips(role) {
  const store = getStore(role);
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, () => SERVER_STATE);
  return { ...state, setTip: store.setTip, saveNow: store.saveNow, retry: store.retry };
}
