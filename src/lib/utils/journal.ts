import type { JournalDay, JournalEntry, Mood } from "@/lib/types/journal";

export type DayPreview = {
  text: string;
  mood?: Mood;
};

export type BuildJournalEntryInput = {
  date: string;
  hour: number;
  content: string;
  mood?: Mood;
  existing?: JournalEntry;
  now: string;
};

/**
 * Build the entry written on save.
 * Content-only saves omit `mood`, so keep the mood already stored on the hour.
 */
export function buildJournalEntry({
  date,
  hour,
  content,
  mood,
  existing,
  now,
}: BuildJournalEntryInput): JournalEntry {
  return {
    id: `${date}-${hour}`,
    date,
    hour,
    content,
    mood: mood ?? existing?.mood,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

export function getDayPreview(day: JournalDay): DayPreview | null {
  const entries = day.entries
    .filter((entry) => entry.content.trim().length > 0)
    .sort((a, b) => a.hour - b.hour);

  const entry = entries[0];
  if (!entry) return null;

  const text = entry.content.trim().replace(/\s+/g, " ");

  return {
    text,
    mood: entry.mood,
  };
}
