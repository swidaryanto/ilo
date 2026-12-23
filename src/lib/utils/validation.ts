import type { JournalDay, JournalEntry, Mood } from "../types/journal.ts";

import { isJournalDate } from "./date.ts";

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

export type TrashAddInput = {
  action: "add";
  day: JournalDay;
};

export type TrashDeleteInput =
  | { action: "emptyTrash" }
  | { action: "restore" | "permanentDelete"; date: string };

function parseJournalDay(value: unknown): JournalDay | null {
  if (!isRecord(value) || typeof value.date !== "string") {
    return null;
  }

  if (!isJournalDate(value.date) || !Array.isArray(value.entries)) {
    return null;
  }

  const entries: JournalEntry[] = [];
  for (const item of value.entries) {
    const parsed = parseJournalEntryInput(item, value.date);
    if (
      !parsed ||
      !isRecord(item) ||
      typeof item.createdAt !== "string" ||
      typeof parsed.updatedAt !== "string"
    ) {
      return null;
    }

    entries.push({
      id: parsed.id,
      date: value.date,
      hour: parsed.hour,
      content: parsed.content,
      mood: parsed.mood,
      createdAt: item.createdAt,
      updatedAt: parsed.updatedAt,
    });
  }

  return { date: value.date, entries };
}

/**
 * Parse a trash add payload and reject impossible dates or malformed entries.
 */
export function parseTrashAddInput(value: unknown): TrashAddInput | null {
  if (!isRecord(value) || value.action !== "add") {
    return null;
  }

  const day = parseJournalDay(value.day);
  if (!day) {
    return null;
  }

  return { action: "add", day };
}

/**
 * Parse a trash delete payload. Restore and permanent delete require a real date.
 */
export function parseTrashDeleteInput(value: unknown): TrashDeleteInput | null {
  if (!isRecord(value) || typeof value.action !== "string") {
    return null;
  }

  if (value.action === "emptyTrash") {
    return { action: "emptyTrash" };
  }

  if (value.action !== "restore" && value.action !== "permanentDelete") {
    return null;
  }

  if (typeof value.date !== "string" || !isJournalDate(value.date)) {
    return null;
  }

  return { action: value.action, date: value.date };
}

export type MigrateTrashItem = {
  day: JournalDay;
  deletedAt: string;
  expiresAt: string;
};

export type MigrateInput = {
  days: JournalDay[];
  trash: MigrateTrashItem[];
};

function parseMigrateTrashItem(value: unknown): MigrateTrashItem | null {
  if (!isRecord(value)) {
    return null;
  }

  const day = parseJournalDay(value.day);
  if (
    !day ||
    typeof value.deletedAt !== "string" ||
    typeof value.expiresAt !== "string"
  ) {
    return null;
  }

  return {
    day,
    deletedAt: value.deletedAt,
    expiresAt: value.expiresAt,
  };
}

/**
 * Parse a local-to-cloud migration payload and reject malformed days or trash.
 */
export function parseMigrateInput(value: unknown): MigrateInput | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.days) ||
    !Array.isArray(value.trash)
  ) {
    return null;
  }

  const days: JournalDay[] = [];
  for (const day of value.days) {
    const parsed = parseJournalDay(day);
    if (!parsed) {
      return null;
    }
    days.push(parsed);
  }

  const trash: MigrateTrashItem[] = [];
  for (const item of value.trash) {
    const parsed = parseMigrateTrashItem(item);
    if (!parsed) {
      return null;
    }
    trash.push(parsed);
  }

  return { days, trash };
}
