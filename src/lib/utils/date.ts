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
