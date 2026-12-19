const pad = (value: number) => String(value).padStart(2, '0');

/** The local calendar date as YYYY-MM-DD. */
export function toLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function utcDay(dateString: string): number {
  const [year, month, day] = dateString.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/** Whole days from `fromDate` to `toDate` (both YYYY-MM-DD). Negative if `toDate` is earlier. */
export function daysBetween(fromDate: string, toDate: string): number {
  return Math.round((utcDay(toDate) - utcDay(fromDate)) / MS_PER_DAY);
}
