import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { getJournalDateFromStorageKey } from "./storage-keys.ts";

describe("getJournalDateFromStorageKey", () => {
  test("returns real journal dates from prefixed keys", () => {
    assert.equal(
      getJournalDateFromStorageKey("journal:2026-12-20", "journal:"),
      "2026-12-20"
    );
    assert.equal(
      getJournalDateFromStorageKey(
        "journal:cloud:user:2024-02-29",
        "journal:cloud:user:"
      ),
      "2024-02-29"
    );
  });

  test("ignores trash keys, impossible dates, and other prefixes", () => {
    assert.equal(
      getJournalDateFromStorageKey("journal:trash", "journal:"),
      null
    );
    assert.equal(
      getJournalDateFromStorageKey("journal:2026-02-31", "journal:"),
      null
    );
    assert.equal(
      getJournalDateFromStorageKey("streak:celebration", "journal:"),
      null
    );
  });
});
