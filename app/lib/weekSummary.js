import { toKey, weekDays } from "./dates";
import { formatMoney, parseAmount } from "./money";

// Total and days worked for one server's week. `days` is { "YYYY-MM-DD": "12.50" }.
export function summarizeWeek(days, monday) {
  const amounts = weekDays(monday)
    .map((date) => parseAmount(days[toKey(date)]))
    .filter((n) => n !== null);
  return {
    total: amounts.reduce((sum, n) => sum + n, 0),
    days: amounts.length,
  };
}

// Total and days worked between two "YYYY-MM-DD" keys (both included).
// Works for months and years: summarizeRange(days, "2026-12-01", "2026-12-31").
export function summarizeRange(days, fromKey, toKey) {
  let total = 0;
  let count = 0;
  for (const [day, value] of Object.entries(days)) {
    if (day < fromKey || day > toKey) continue;
    const n = parseAmount(value);
    if (n === null) continue;
    total += n;
    count += 1;
  }
  return { total, days: count };
}

// Average per day worked, or "—" if no days were worked.
export function formatAverage(total, days) {
  return days > 0 ? formatMoney(total / days) : "—";
}
