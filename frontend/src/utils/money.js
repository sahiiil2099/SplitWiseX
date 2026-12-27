// All amounts cross the API as integer paise. These helpers are the only
// place that conversion happens, so the rest of the app never guesses.

const formatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

/** Integer paise -> display string, e.g. 150075 -> "₹1,500.75" */
export function formatPaise(paise) {
  if (paise === null || paise === undefined || Number.isNaN(paise)) return '—';
  return formatter.format(paise / 100);
}

/** Rupee input string (what a user types) -> integer paise for the API. */
export function rupeesToPaise(value) {
  const n = parseFloat(value);
  if (Number.isNaN(n)) return null;
  return Math.round(n * 100);
}

/** Integer paise -> rupee string suitable for an <input type="number">. */
export function paiseToRupeeInput(paise) {
  if (paise === null || paise === undefined) return '';
  return (paise / 100).toString();
}
