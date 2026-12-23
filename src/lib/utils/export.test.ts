import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { JournalDay } from "../types/journal.ts";

import {
  buildJournalJsonExport,
  buildJournalTextExport,
  journalExportFilename,
} from "./export.ts";

const exportedAt = new Date("2026-12-20T20:00:00.000Z");

const days: JournalDay[] = [
  {
    date: "2026-12-20",
    entries: [
      {
        id: "2026-12-20-9",
        date: "2026-12-20",
        hour: 9,
        content: "Morning note",
        createdAt: "2026-12-20T16:00:00.000Z",
        updatedAt: "2026-12-20T16:00:00.000Z",
      },
      {
        id: "2026-12-20-10",
        date: "2026-12-20",
        hour: 10,
        content: "   ",
        createdAt: "2026-12-20T17:00:00.000Z",
        updatedAt: "2026-12-20T17:00:00.000Z",
      },
    ],
  },
  {
    date: "2026-12-19",
    entries: [
      {
        id: "2026-12-19-8",
        date: "2026-12-19",
        hour: 8,
        content: "",
        createdAt: "2026-12-19T16:00:00.000Z",
        updatedAt: "2026-12-19T16:00:00.000Z",
      },
    ],
  },
];

describe("journalExportFilename", () => {
  test("uses the local calendar date in txt and json filenames", () => {
    assert.equal(
      journalExportFilename(exportedAt, "txt"),
      "ilo-journal-2026-12-20.txt"
    );
    assert.equal(
      journalExportFilename(exportedAt, "json"),
      "ilo-journal-2026-12-20.json"
    );
  });
});

describe("buildJournalJsonExport", () => {
  test("serializes days with app metadata", () => {
    const parsed = JSON.parse(buildJournalJsonExport(days, exportedAt)) as {
      app: string;
      version: number;
      exportedAt: string;
      days: JournalDay[];
    };

    assert.equal(parsed.app, "ilo");
    assert.equal(parsed.version, 1);
    assert.equal(parsed.exportedAt, exportedAt.toISOString());
    assert.equal(parsed.days.length, 2);
  });
});

describe("buildJournalTextExport", () => {
  test("includes written entries and skips blank hours and empty days", () => {
    const text = buildJournalTextExport(days, exportedAt);

    assert.match(text, /^ilo Journal Export\nGenerated on: /);
    assert.match(text, /Sunday, December 20, 2026/);
    assert.match(text, /09:00 - Morning note/);
    assert.doesNotMatch(text, /10:00 -/);
    assert.doesNotMatch(text, /Saturday, December 19, 2026/);
  });
});
