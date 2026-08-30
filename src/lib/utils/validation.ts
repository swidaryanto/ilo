/**
 * Return true when `hour` is an integer journal hour from 0 through 23.
 */
export function isJournalHour(hour: unknown): hour is number {
  return (
    typeof hour === "number" &&
    Number.isInteger(hour) &&
    hour >= 0 &&
    hour <= 23
  );
}
