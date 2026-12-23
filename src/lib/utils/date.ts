const JOURNAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Parse a YYYY-MM-DD string as a local calendar date.
 * `new Date("YYYY-MM-DD")` is treated as UTC midnight, which shifts the
 * local day backward in timezones west of UTC.
 */
export function parseLocalDate(dateString: string): Date {
  return new Date(`${dateString}T00:00:00`);
}

/**
 * Return true when `dateString` is a real local calendar day in YYYY-MM-DD form.
 * Impossible dates such as 2026-02-31 overflow in `Date` and fail the round-trip.
 */
export function isJournalDate(dateString: string): boolean {
  if (!JOURNAL_DATE_PATTERN.test(dateString)) {
    return false;
  }

  const parsed = parseLocalDate(dateString);
  return !Number.isNaN(parsed.getTime()) && formatDate(parsed) === dateString;
}

export function formatDateDisplay(dateString: string): string {
  const date = parseLocalDate(dateString);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatDateShortDisplay(dateString: string): string {
  const date = parseLocalDate(dateString);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatHour(hour: number): string {
  return hour.toString().padStart(2, "0") + ":00";
}
