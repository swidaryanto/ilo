import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { isJournalHour, isMood } from "./validation.ts";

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
