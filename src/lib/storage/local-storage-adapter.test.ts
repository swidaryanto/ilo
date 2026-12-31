import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";

import type { JournalEntry } from "../types/journal.ts";

import { LocalStorageAdapter } from "./local-storage-adapter.ts";

type StorageMap = Map<string, string>;

function createMemoryStorage(store: StorageMap): Storage {
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

function entry(
  overrides: Partial<JournalEntry> & Pick<JournalEntry, "hour" | "content">
): JournalEntry {
  const date = overrides.date ?? "2026-12-20";
  return {
    id: `${date}-${overrides.hour}`,
    date,
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:00.000Z",
    ...overrides,
  };
}

describe("LocalStorageAdapter", () => {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;
  let store: StorageMap;

  beforeEach(() => {
    store = new Map();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: globalThis,
    });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: createMemoryStorage(store),
    });
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      Reflect.deleteProperty(globalThis, "window");
    } else {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: originalWindow,
      });
    }

    if (originalLocalStorage === undefined) {
      Reflect.deleteProperty(globalThis, "localStorage");
    } else {
      Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: originalLocalStorage,
      });
    }
  });

  test("saves, updates, and reads entries for a date", async () => {
    const storage = new LocalStorageAdapter();

    await storage.saveEntry(entry({ hour: 9, content: "Morning note" }));
    await storage.saveEntry(
      entry({ hour: 9, content: "Updated morning note" })
    );
    await storage.saveEntry(entry({ hour: 14, content: "Afternoon note" }));

    assert.deepEqual(await storage.getEntries("2026-12-20"), [
      entry({ hour: 9, content: "Updated morning note" }),
      entry({ hour: 14, content: "Afternoon note" }),
    ]);
    assert.deepEqual(await storage.getDay("2026-12-20"), {
      date: "2026-12-20",
      entries: [
        entry({ hour: 9, content: "Updated morning note" }),
        entry({ hour: 14, content: "Afternoon note" }),
      ],
    });
  });

  test("returns an empty list for missing or malformed stored data", async () => {
    const storage = new LocalStorageAdapter();

    assert.deepEqual(await storage.getEntries("2026-12-20"), []);
    assert.equal(await storage.getDay("2026-12-20"), null);

    store.set("journal:2026-12-20", "{not json");
    assert.deepEqual(await storage.getEntries("2026-12-20"), []);
  });

  test("deletes one entry and removes the day key when none remain", async () => {
    const storage = new LocalStorageAdapter();
    await storage.saveEntry(entry({ hour: 9, content: "Morning note" }));
    await storage.saveEntry(entry({ hour: 14, content: "Afternoon note" }));

    await storage.deleteEntry("2026-12-20-9", "2026-12-20");
    assert.deepEqual(await storage.getEntries("2026-12-20"), [
      entry({ hour: 14, content: "Afternoon note" }),
    ]);

    await storage.deleteEntry("2026-12-20-14", "2026-12-20");
    assert.equal(store.has("journal:2026-12-20"), false);
    assert.equal(await storage.getDay("2026-12-20"), null);
  });

  test("restores a missing entry in hour order without duplicating", async () => {
    const storage = new LocalStorageAdapter();
    await storage.saveEntry(entry({ hour: 14, content: "Afternoon note" }));

    await storage.restoreEntry(entry({ hour: 9, content: "Morning note" }));
    await storage.restoreEntry(
      entry({ hour: 9, content: "Ignored duplicate" })
    );

    assert.deepEqual(await storage.getEntries("2026-12-20"), [
      entry({ hour: 9, content: "Morning note" }),
      entry({ hour: 14, content: "Afternoon note" }),
    ]);
  });

  test("lists journal days newest first and ignores trash keys", async () => {
    const storage = new LocalStorageAdapter();
    await storage.saveEntry(
      entry({ date: "2026-12-19", hour: 8, content: "Yesterday" })
    );
    await storage.saveEntry(
      entry({ date: "2026-12-20", hour: 18, content: "Evening" })
    );
    await storage.saveEntry(
      entry({ date: "2026-12-20", hour: 7, content: "Morning" })
    );
    store.set(
      "journal:trash",
      JSON.stringify([{ day: { date: "2026-12-18" } }])
    );
    store.set(
      "journal:2026-02-31",
      JSON.stringify([entry({ hour: 1, content: "bad" })])
    );
    store.set("streak:celebration", "true");

    const days = await storage.getAllDays();

    assert.deepEqual(
      days.map((day) => day.date),
      ["2026-12-20", "2026-12-19"]
    );
    assert.deepEqual(
      days[0]?.entries.map((item) => item.hour),
      [7, 18]
    );
  });

  test("replaceEntries sorts by hour and clears the key for an empty day", async () => {
    const storage = new LocalStorageAdapter();

    await storage.replaceEntries("2026-12-20", [
      entry({ hour: 16, content: "Later" }),
      entry({ hour: 8, content: "Earlier" }),
    ]);
    assert.deepEqual(
      (await storage.getEntries("2026-12-20")).map((item) => item.hour),
      [8, 16]
    );

    await storage.replaceEntries("2026-12-20", []);
    assert.equal(store.has("journal:2026-12-20"), false);
  });

  test("replaceAllDays rewrites journal dates and leaves trash alone", async () => {
    const storage = new LocalStorageAdapter();
    await storage.saveEntry(
      entry({ date: "2026-12-18", hour: 10, content: "Old day" })
    );
    store.set("journal:trash", "keep-me");

    await storage.replaceAllDays([
      {
        date: "2026-12-20",
        entries: [entry({ hour: 11, content: "Replacement" })],
      },
    ]);

    assert.equal(store.has("journal:2026-12-18"), false);
    assert.equal(store.get("journal:trash"), "keep-me");
    assert.deepEqual(await storage.getEntries("2026-12-20"), [
      entry({ hour: 11, content: "Replacement" }),
    ]);
  });

  test("deleteDay removes only that date", async () => {
    const storage = new LocalStorageAdapter();
    await storage.saveEntry(
      entry({ date: "2026-12-19", hour: 8, content: "Keep" })
    );
    await storage.saveEntry(
      entry({ date: "2026-12-20", hour: 9, content: "Drop" })
    );

    await storage.deleteDay("2026-12-20");

    assert.equal(await storage.getDay("2026-12-20"), null);
    assert.deepEqual(await storage.getEntries("2026-12-19"), [
      entry({ date: "2026-12-19", hour: 8, content: "Keep" }),
    ]);
  });

  test("uses a custom storage prefix", async () => {
    const storage = new LocalStorageAdapter("journal:cloud:user:");
    await storage.saveEntry(entry({ hour: 9, content: "Cloud note" }));

    assert.equal(store.has("journal:2026-12-20"), false);
    assert.equal(store.has("journal:cloud:user:2026-12-20"), true);
    assert.deepEqual(await storage.getAllDays(), [
      {
        date: "2026-12-20",
        entries: [entry({ hour: 9, content: "Cloud note" })],
      },
    ]);
  });

  test("throws a quota error when localStorage is full", async () => {
    const storage = new LocalStorageAdapter();
    const memory = createMemoryStorage(store);
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        ...memory,
        setItem(key: string, value: string) {
          if (key.startsWith("journal:")) {
            throw new DOMException("quota exceeded", "QuotaExceededError");
          }
          memory.setItem(key, value);
        },
      },
    });

    await assert.rejects(
      () => storage.saveEntry(entry({ hour: 9, content: "Too much" })),
      /Storage quota exceeded/
    );
  });

  test("returns empty reads and rejects writes when window is missing", async () => {
    Reflect.deleteProperty(globalThis, "window");
    const storage = new LocalStorageAdapter();

    assert.deepEqual(await storage.getEntries("2026-12-20"), []);
    assert.deepEqual(await storage.getAllDays(), []);
    await assert.rejects(
      () => storage.saveEntry(entry({ hour: 9, content: "Nope" })),
      /not running in browser/
    );
  });
});
