import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { isJournalHour } from "./validation.ts";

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
