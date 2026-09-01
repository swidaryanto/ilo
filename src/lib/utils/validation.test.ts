import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  isJournalHour,
  isMood,
  parseJournalEntryInput,
  parseMigrateInput,
  parseTrashAddInput,
  parseTrashDeleteInput,
} from "./validation.ts";

describe("isJournalHour", () => {
  test("accepts integer hours from 0 through 23", () => {
    assert.equal(isJournalHour(0), true);
    assert.equal(isJournalHour(9), true);
    assert.equal(isJournalHour(23), true);
  });

  test("rejects hours outside the journal day and non-integers", () => {
    assert.equal(isJournalHour(-1), false);
    assert.equal(isJournalHour(24), false);
    assert.equal(isJournalHour(9.5), false);
    assert.equal(isJournalHour("9"), false);
    assert.equal(isJournalHour(Number.NaN), false);
    assert.equal(isJournalHour(null), false);
    assert.equal(isJournalHour(undefined), false);
  });
});

describe("isMood", () => {
  test("accepts the six supported journal moods", () => {
    assert.equal(isMood("happy"), true);
    assert.equal(isMood("sad"), true);
    assert.equal(isMood("frustrated"), true);
    assert.equal(isMood("tired"), true);
    assert.equal(isMood("excited"), true);
    assert.equal(isMood("calm"), true);
  });

  test("rejects unknown moods and non-strings", () => {
    assert.equal(isMood("angry"), false);
    assert.equal(isMood("Happy"), false);
    assert.equal(isMood(""), false);
    assert.equal(isMood(null), false);
    assert.equal(isMood(undefined), false);
    assert.equal(isMood(1), false);
  });
});

describe("parseJournalEntryInput", () => {
  test("accepts a well-formed entry for the route date", () => {
    assert.deepEqual(
      parseJournalEntryInput(
        {
          id: "2026-12-20-9",
          date: "2026-12-20",
          hour: 9,
          content: "Morning note",
          mood: "calm",
          updatedAt: "2026-12-20T16:00:00.000Z",
        },
        "2026-12-20"
      ),
      {
        id: "2026-12-20-9",
        hour: 9,
        content: "Morning note",
        mood: "calm",
        updatedAt: "2026-12-20T16:00:00.000Z",
      }
    );
  });

  test("rejects invalid hours, moods, IDs, and content types", () => {
    const valid = {
      id: "2026-12-20-9",
      date: "2026-12-20",
      hour: 9,
      content: "Morning note",
    };

    assert.equal(
      parseJournalEntryInput({ ...valid, hour: 24 }, "2026-12-20"),
      null
    );
    assert.equal(
      parseJournalEntryInput({ ...valid, mood: "angry" }, "2026-12-20"),
      null
    );
    assert.equal(
      parseJournalEntryInput({ ...valid, id: "2026-12-20-10" }, "2026-12-20"),
      null
    );
    assert.equal(
      parseJournalEntryInput({ ...valid, content: 12 }, "2026-12-20"),
      null
    );
    assert.equal(
      parseJournalEntryInput({ ...valid, date: "2026-12-21" }, "2026-12-20"),
      null
    );
    assert.equal(parseJournalEntryInput(null, "2026-12-20"), null);
  });
});

describe("parseTrashAddInput", () => {
  const day = {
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
    ],
  };

  test("accepts a trash add payload with a real journal date", () => {
    assert.deepEqual(parseTrashAddInput({ action: "add", day }), {
      action: "add",
      day: {
        date: "2026-12-20",
        entries: [
          {
            id: "2026-12-20-9",
            date: "2026-12-20",
            hour: 9,
            content: "Morning note",
            mood: undefined,
            createdAt: "2026-12-20T16:00:00.000Z",
            updatedAt: "2026-12-20T16:00:00.000Z",
          },
        ],
      },
    });
  });

  test("rejects impossible dates and malformed trash days", () => {
    assert.equal(
      parseTrashAddInput({
        action: "add",
        day: { ...day, date: "2026-02-31" },
      }),
      null
    );
    assert.equal(parseTrashAddInput({ action: "add" }), null);
    assert.equal(parseTrashAddInput({ action: "restore", day }), null);
  });
});

describe("parseTrashDeleteInput", () => {
  test("accepts empty trash and dated restore or delete actions", () => {
    assert.deepEqual(parseTrashDeleteInput({ action: "emptyTrash" }), {
      action: "emptyTrash",
    });
    assert.deepEqual(
      parseTrashDeleteInput({ action: "restore", date: "2026-12-20" }),
      { action: "restore", date: "2026-12-20" }
    );
    assert.deepEqual(
      parseTrashDeleteInput({
        action: "permanentDelete",
        date: "2026-12-20",
      }),
      { action: "permanentDelete", date: "2026-12-20" }
    );
  });

  test("rejects missing or impossible dates", () => {
    assert.equal(parseTrashDeleteInput({ action: "restore" }), null);
    assert.equal(
      parseTrashDeleteInput({ action: "permanentDelete", date: "2026-02-31" }),
      null
    );
    assert.equal(
      parseTrashDeleteInput({ action: "add", date: "2026-12-20" }),
      null
    );
  });
});

describe("parseMigrateInput", () => {
  const day = {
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
    ],
  };

  test("accepts empty collections and well-formed days", () => {
    assert.deepEqual(parseMigrateInput({ days: [], trash: [] }), {
      days: [],
      trash: [],
    });
    assert.equal(parseMigrateInput({ days: [day], trash: [] })?.days.length, 1);
  });

  test("rejects missing arrays and impossible dates", () => {
    assert.equal(parseMigrateInput({ days: [] }), null);
    assert.equal(
      parseMigrateInput({
        days: [{ ...day, date: "2026-02-31" }],
        trash: [],
      }),
      null
    );
    assert.equal(
      parseMigrateInput({
        days: [],
        trash: [{ day, deletedAt: "2026-12-20T16:00:00.000Z" }],
      }),
      null
    );
  });
});
