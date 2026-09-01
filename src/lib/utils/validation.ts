import type { Mood } from "../types/journal.ts";

const JOURNAL_MOODS: readonly Mood[] = [
  "happy",
  "sad",
  "frustrated",
  "tired",
  "excited",
  "calm",
];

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

/**
 * Return true when `value` is one of the supported journal moods.
 */
export function isMood(value: unknown): value is Mood {
  return JOURNAL_MOODS.some((mood) => mood === value);
}
