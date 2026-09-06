import { isJournalDate } from "./date.ts";

/**
 * Extract a real journal date from a localStorage key.
 * Special keys such as `journal:trash` and impossible dates are ignored.
 */
export function getJournalDateFromStorageKey(
  key: string,
  prefix: string
): string | null {
  if (!key.startsWith(prefix)) {
    return null;
  }

  const date = key.slice(prefix.length);
  return isJournalDate(date) ? date : null;
}
