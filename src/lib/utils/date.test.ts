import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  formatDate,
  formatDateDisplay,
  formatDateShortDisplay,
  formatHour,
  isJournalDate,
  parseLocalDate,
} from "./date.ts";
import { calculateCurrentStreak } from "./streak.ts";

describe("formatDate", () => {
  test("pads month and day in the local calendar date", () => {
    assert.equal(formatDate(new Date(2026, 0, 5)), "2026-01-05");
  });

  test("keeps the local calendar day after UTC has rolled over", () => {
    // 04:30 UTC on Dec 21 is still Dec 20 evening in America/Los_Angeles.
    const eveningInLosAngeles = new Date("2026-12-21T04:30:00.000Z");

    assert.equal(formatDate(eveningInLosAngeles), "2026-12-20");
    assert.equal(eveningInLosAngeles.toISOString().slice(0, 10), "2026-12-21");
  });
});

describe("parseLocalDate", () => {
  test("keeps a YYYY-MM-DD string on the local calendar day", () => {
    const parsed = parseLocalDate("2026-12-20");

    assert.equal(parsed.getFullYear(), 2026);
    assert.equal(parsed.getMonth(), 11);
    assert.equal(parsed.getDate(), 20);
    assert.equal(formatDate(parsed), "2026-12-20");
  });
});

describe("formatDateDisplay", () => {
  test("formats a journal date as a long local weekday string", () => {
    assert.equal(formatDateDisplay("2026-12-20"), "Sunday, December 20, 2026");
  });
});

describe("formatDateShortDisplay", () => {
  test("formats a journal date as a short local weekday string", () => {
    assert.equal(formatDateShortDisplay("2026-12-20"), "Sun, Dec 20");
  });
});

describe("formatHour", () => {
  test("pads hours as HH:00 labels", () => {
    assert.equal(formatHour(0), "00:00");
    assert.equal(formatHour(9), "09:00");
    assert.equal(formatHour(23), "23:00");
  });
});

describe("isJournalDate", () => {
  test("accepts real YYYY-MM-DD calendar days", () => {
    assert.equal(isJournalDate("2026-12-20"), true);
    assert.equal(isJournalDate("2024-02-29"), true);
  });

  test("rejects impossible calendar days and malformed values", () => {
    assert.equal(isJournalDate("2025-02-29"), false);
    assert.equal(isJournalDate("2026-02-31"), false);
    assert.equal(isJournalDate("2026-04-31"), false);
    assert.equal(isJournalDate("2026-13-01"), false);
    assert.equal(isJournalDate("2026-00-10"), false);
    assert.equal(isJournalDate("2026-12-00"), false);
    assert.equal(isJournalDate("2026-1-05"), false);
    assert.equal(isJournalDate("2026-12-20T00:00:00"), false);
    assert.equal(isJournalDate("trash"), false);
    assert.equal(isJournalDate(""), false);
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

  test("counts a streak from unsorted dates", () => {
    assert.equal(
      calculateCurrentStreak(
        ["2026-12-20", "2026-12-18", "2026-12-19"],
        "2026-12-20"
      ),
      3
    );
  });

  test("does not inflate a streak when dates are duplicated", () => {
    assert.equal(
      calculateCurrentStreak(
        ["2026-12-19", "2026-12-20", "2026-12-20"],
        "2026-12-20"
      ),
      2
    );
  });

  test("counts a streak across a month boundary", () => {
    assert.equal(
      calculateCurrentStreak(
        ["2026-01-30", "2026-01-31", "2026-02-01"],
        "2026-02-01"
      ),
      3
    );
  });

  test("returns 1 when only today has an entry", () => {
    assert.equal(calculateCurrentStreak(["2026-12-20"], "2026-12-20"), 1);
  });

  test("returns 0 when today is not a real calendar date", () => {
    assert.equal(calculateCurrentStreak(["2026-03-03"], "2026-02-31"), 0);
  });

  test("ignores impossible dates in the entry history", () => {
    assert.equal(
      calculateCurrentStreak(
        ["2026-02-31", "2026-12-19", "2026-12-20"],
        "2026-12-20"
      ),
      2
    );
  });
});
