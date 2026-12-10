// Date helpers. Everything uses the browser's local time so a week never
// shifts by a day because of UTC conversion.

export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Monday of the week containing `date` (weeks run Monday to Sunday).
export function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (d.getDay() + 6) % 7; // getDay(): Sun=0 ... Sat=6
  d.setDate(d.getDate() - daysSinceMonday);
  return d;
}

export function addDays(date, n) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + n);
  return d;
}

export function addWeeks(date, n) {
  return addDays(date, n * 7);
}

// "YYYY-MM-DD" in local time. Used as the key for a week (its Monday) or a day.
export function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// The 7 dates of the week starting on `monday`.
export function weekDays(monday) {
  return DAY_NAMES.map((_, i) => addDays(monday, i));
}

// "Dec 7 – 13, 2026", "Nov 30 – Dec 6, 2026" or "Dec 28, 2026 – Jan 3, 2027".
export function formatWeekLabel(monday) {
  const sunday = addDays(monday, 6);
  const month = (d) => d.toLocaleDateString("en-US", { month: "short" });
  const y1 = monday.getFullYear();
  const y2 = sunday.getFullYear();

  if (y1 !== y2) {
    return `${month(monday)} ${monday.getDate()}, ${y1} – ${month(sunday)} ${sunday.getDate()}, ${y2}`;
  }
  if (monday.getMonth() !== sunday.getMonth()) {
    return `${month(monday)} ${monday.getDate()} – ${month(sunday)} ${sunday.getDate()}, ${y2}`;
  }
  return `${month(monday)} ${monday.getDate()} – ${sunday.getDate()}, ${y2}`;
}
