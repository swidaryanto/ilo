import type { Mood } from "../types/journal.ts";

export type JournalEntryInput = {
  id: string;
  hour: number;
  content: string;
  mood?: Mood;
  updatedAt?: string;
};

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Parse a journal entry payload for `date`.
 * Rejects mismatched IDs, invalid hours, non-string content, and unknown moods.
 */
export function parseJournalEntryInput(
  value: unknown,
  date: string
): JournalEntryInput | null {
  if (!isRecord(value)) {
    return null;
  }

  const { id, hour, content, mood, updatedAt, date: entryDate } = value;

  if (typeof id !== "string" || !isJournalHour(hour)) {
    return null;
  }

  if (id !== `${date}-${hour}`) {
    return null;
  }

  if (typeof content !== "string") {
    return null;
  }

  if (entryDate !== undefined && entryDate !== date) {
    return null;
  }

  if (mood !== undefined && mood !== null && !isMood(mood)) {
    return null;
  }

  let parsedUpdatedAt: string | undefined;
  if (updatedAt !== undefined) {
    if (typeof updatedAt !== "string") {
      return null;
    }
    parsedUpdatedAt = updatedAt;
  }

  return {
    id,
    hour,
    content,
    mood: isMood(mood) ? mood : undefined,
    updatedAt: parsedUpdatedAt,
  };
}
