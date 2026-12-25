import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { JournalDay, JournalEntry } from "../types/journal.ts";

import { buildJournalEntry, getDayPreview } from "./journal.ts";

function entry(
  overrides: Partial<JournalEntry> & Pick<JournalEntry, "hour" | "content">
): JournalEntry {
  return {
    id: `2026-12-20-${overrides.hour}`,
    date: "2026-12-20",
    mood: undefined,
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:00.000Z",
    ...overrides,
  };
}

describe("getDayPreview", () => {
  test("returns null when a day has no written content", () => {
    const day: JournalDay = {
      date: "2026-12-20",
      entries: [
        entry({ hour: 9, content: "   " }),
        entry({ hour: 10, content: "" }),
      ],
    };

    assert.equal(getDayPreview(day), null);
  });

  test("uses the earliest hour with content and collapses whitespace", () => {
    const day: JournalDay = {
      date: "2026-12-20",
      entries: [
        entry({ hour: 15, content: "Afternoon note" }),
        entry({ hour: 8, content: "  Morning\n  note  " }),
      ],
    };

    assert.deepEqual(getDayPreview(day), {
      text: "Morning note",
      mood: undefined,
    });
  });

  test("includes the mood from the previewed entry", () => {
    const day: JournalDay = {
      date: "2026-12-20",
      entries: [entry({ hour: 11, content: "Felt good", mood: "happy" })],
    };

    assert.deepEqual(getDayPreview(day), {
      text: "Felt good",
      mood: "happy",
    });
  });
});

describe("buildJournalEntry", () => {
  const now = "2026-12-20T18:00:00.000Z";

  test("creates a new hour entry without a mood", () => {
    assert.deepEqual(
      buildJournalEntry({
        date: "2026-12-20",
        hour: 9,
        content: "Morning note",
        now,
      }),
      {
        id: "2026-12-20-9",
        date: "2026-12-20",
        hour: 9,
        content: "Morning note",
        mood: undefined,
        createdAt: now,
        updatedAt: now,
      }
    );
  });

  test("keeps the stored mood when a content save omits mood", () => {
    const existing = entry({
      hour: 9,
      content: "Morning note",
      mood: "calm",
    });

    assert.deepEqual(
      buildJournalEntry({
        date: "2026-12-20",
        hour: 9,
        content: "Updated morning note",
        existing,
        now,
      }),
      {
        id: "2026-12-20-9",
        date: "2026-12-20",
        hour: 9,
        content: "Updated morning note",
        mood: "calm",
        createdAt: existing.createdAt,
        updatedAt: now,
      }
    );
  });

  test("replaces the stored mood when a save includes a mood", () => {
    const existing = entry({
      hour: 9,
      content: "Morning note",
      mood: "calm",
    });

    assert.equal(
      buildJournalEntry({
        date: "2026-12-20",
        hour: 9,
        content: "Morning note",
        mood: "happy",
        existing,
        now,
      }).mood,
      "happy"
    );
  });
});
