// FAKE DATA ONLY. Made-up names and numbers for building the UI.
// This file goes away once Supabase is connected.

import { fromKey, toKey, addDays, DAY_NAMES } from "./dates";

export const SERVERS = [
  { id: "s1", name: "Avery Stone" },
  { id: "s2", name: "Jordan Pike" },
  { id: "s3", name: "Maya Fenwick" },
  { id: "s4", name: "Sam Ortega" },
  { id: "s5", name: "Riley Quill" },
  { id: "s6", name: "Theo Banks" },
];

// Small seeded random number generator, so each week always gets the same
// fake numbers when you navigate back to it.
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Returns { [serverId]: ["", "142.50", ...7 values] } for the week starting
// on `weekKey`. Days after `todayKey` are left blank (not worked yet).
export function generateWeek(weekKey, todayKey) {
  const monday = fromKey(weekKey);
  const week = {};

  for (const server of SERVERS) {
    const rand = seededRandom(hashString(`${weekKey}:${server.id}`));
    week[server.id] = DAY_NAMES.map((_, i) => {
      const worked = rand() < 0.7;
      const amount = (Math.round(rand() * 20000) + 4000) / 100; // $40.00–$240.00
      if (toKey(addDays(monday, i)) > todayKey) return "";
      return worked ? amount.toFixed(2) : "";
    });
  }
  return week;
}
