import { formatDate, isJournalDate, parseLocalDate } from "./date.ts";

/**
 * Count consecutive journal days ending on `today`.
 * `datesWithEntries` should already be limited to days that have content.
 * Invalid calendar dates are ignored so a malformed value cannot shift the streak.
 */
export function calculateCurrentStreak(
  datesWithEntries: readonly string[],
  today: string
): number {
  if (!isJournalDate(today)) {
    return 0;
  }

  const sortedDays = datesWithEntries
    .filter(isJournalDate)
    .sort((a, b) => b.localeCompare(a));

  let currentStreak = 0;
  const checkDate = parseLocalDate(today);

  for (const date of sortedDays) {
    const expectedDate = formatDate(checkDate);
    if (date === expectedDate) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (date < expectedDate) {
      break;
    }
  }

  return currentStreak;
}
