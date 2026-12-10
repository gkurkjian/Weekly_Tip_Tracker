// Tip values are kept as strings while editing ("", "12", "12.5").
// A blank cell means the server did not work that day; "0" means they worked
// but made no tips.

// Allows digits with up to 2 decimal places, or an empty string.
export const AMOUNT_PATTERN = /^\d*\.?\d{0,2}$/;

export function parseAmount(value) {
  if (value === "" || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function sumRow(row) {
  return row.reduce((total, value) => total + (parseAmount(value) ?? 0), 0);
}

export function daysWorked(row) {
  return row.filter((value) => parseAmount(value) !== null).length;
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatMoney(n) {
  return currency.format(n);
}
