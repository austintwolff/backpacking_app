const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseVisitedOn(value: string | undefined) {
  const match = value ? /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(value) : null;
  if (!match) return null;
  return { year: match[1], month: match[2] ? Number(match[2]) : null, day: match[3] ? Number(match[3]) : null };
}

/** "2024-07" becomes "Jul 2024". Unrecognised values pass through unchanged. */
export function formatVisitedOn(value: string | undefined): string | null {
  if (!value) return null;
  const date = parseVisitedOn(value);
  if (!date) return value;
  if (!date.month) return date.year;
  const month = MONTH_NAMES[date.month - 1].slice(0, 3);
  return date.day ? `${month} ${date.day}, ${date.year}` : `${month} ${date.year}`;
}

/** "2024-07" becomes "July 2024", for the trip page's dateline. */
export function formatVisitedOnLong(value: string | undefined): string | null {
  if (!value) return null;
  const date = parseVisitedOn(value);
  if (!date) return value;
  if (!date.month) return date.year;
  const month = MONTH_NAMES[date.month - 1];
  return date.day ? `${month} ${date.day}, ${date.year}` : `${month} ${date.year}`;
}

/** Whole numbers with thousands separators: 7200 becomes "7,200". */
export function formatCount(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** One decimal place, dropped when it is zero: 38.4 stays, 12.0 becomes "12". */
export function formatMiles(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const [whole, fraction] = rounded.toFixed(1).split('.');
  const grouped = formatCount(Number(whole));
  return fraction === '0' ? grouped : `${grouped}.${fraction}`;
}

export function plural(count: number, one: string, many: string): string {
  return `${formatCount(count)} ${count === 1 ? one : many}`;
}

/** Parses a typed number, accepting "1,200" and blank. Returns undefined when not a positive number. */
export function parsePositive(text: string): number | undefined {
  const value = Number(text.replace(/,/g, '').trim());
  return text.trim() !== '' && Number.isFinite(value) && value > 0 ? value : undefined;
}
