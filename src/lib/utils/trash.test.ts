import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { dedupeTrashItemsByDate, replaceTrashItemForDate } from "./trash.ts";

type TestTrashItem = {
  day: { date: string; label: string };
  deletedAt: string;
};

function item(date: string, label: string): TestTrashItem {
  return {
    day: { date, label },
    deletedAt: `${date}T16:00:00.000Z`,
  };
}

describe("replaceTrashItemForDate", () => {
  test("adds a new date to the front of trash", () => {
    const existing = [item("2026-12-19", "older")];
    const next = item("2026-12-20", "today");

    assert.deepEqual(replaceTrashItemForDate(existing, next), [
      next,
      existing[0],
    ]);
  });

  test("replaces an earlier snapshot of the same date", () => {
    const previous = item("2026-12-20", "first delete");
    const other = item("2026-12-19", "other day");
    const next = item("2026-12-20", "second delete");

    assert.deepEqual(replaceTrashItemForDate([previous, other], next), [
      next,
      other,
    ]);
  });
});

describe("dedupeTrashItemsByDate", () => {
  test("keeps the newest item when a date appears more than once", () => {
    const newest = item("2026-12-20", "second delete");
    const oldest = item("2026-12-20", "first delete");
    const other = item("2026-12-19", "other day");

    assert.deepEqual(dedupeTrashItemsByDate([newest, other, oldest]), [
      newest,
      other,
    ]);
  });

  test("drops malformed items that have no journal date", () => {
    const valid = item("2026-12-20", "today");

    assert.deepEqual(
      dedupeTrashItemsByDate([
        valid,
        { deletedAt: "2026-12-20T16:00:00.000Z" },
      ]),
      [valid]
    );
  });
});
