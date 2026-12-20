import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { formatDate, parseLocalDate } from "./date.ts";
import { calculateCurrentStreak } from "./streak.ts";

describe("parseLocalDate", () => {
  test("keeps a YYYY-MM-DD string on the local calendar day", () => {
    const parsed = parseLocalDate("2026-12-20");

    assert.equal(parsed.getFullYear(), 2026);
    assert.equal(parsed.getMonth(), 11);
    assert.equal(parsed.getDate(), 20);
    assert.equal(formatDate(parsed), "2026-12-20");
  });
});

describe("calculateCurrentStreak", () => {
  test("counts consecutive days ending today", () => {
    assert.equal(
      calculateCurrentStreak(
        ["2026-12-18", "2026-12-19", "2026-12-20"],
        "2026-12-20"
      ),
      3
    );
  });

  test("stops at the first gap", () => {
    assert.equal(
      calculateCurrentStreak(
        ["2026-12-17", "2026-12-19", "2026-12-20"],
        "2026-12-20"
      ),
      2
    );
  });

  test("returns 0 when today has no entry", () => {
    assert.equal(
      calculateCurrentStreak(["2026-12-18", "2026-12-19"], "2026-12-20"),
      0
    );
  });

  test("returns 0 for an empty history", () => {
    assert.equal(calculateCurrentStreak([], "2026-12-20"), 0);
  });
});
