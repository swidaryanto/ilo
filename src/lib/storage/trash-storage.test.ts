import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";

import type { JournalDay, JournalEntry } from "../types/journal.ts";

import { TrashStorage, type TrashItem } from "./trash-storage.ts";

type StorageMap = Map<string, string>;

const TRASH_KEY = "journal:trash";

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

function day(
  date: string,
  entries: JournalEntry[] = [entry({ date, hour: 9, content: "Note" })]
): JournalDay {
  return { date, entries };
}

function trashItem(
  date: string,
  overrides: Partial<TrashItem> = {}
): TrashItem {
  return {
    day: day(date),
    deletedAt: `${date}T16:00:00.000Z`,
    expiresAt: "2099-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("TrashStorage", () => {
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

  test("adds a deleted day and lists it from trash", async () => {
    const storage = new TrashStorage();
    const deleted = day("2026-12-20", [
      entry({ hour: 9, content: "Morning note" }),
    ]);

    await storage.addToTrash(deleted);

    const items = await storage.getTrashItems();
    assert.equal(items.length, 1);
    assert.deepEqual(items[0]?.day, deleted);
    assert.equal(await storage.getTrashCount(), 1);

    const expiresAt = Date.parse(items[0]?.expiresAt ?? "");
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    assert.ok(expiresAt - Date.now() > thirtyDaysMs - 5_000);
    assert.ok(expiresAt - Date.now() <= thirtyDaysMs + 5_000);
  });

  test("keeps one trash snapshot per date", async () => {
    const storage = new TrashStorage();

    await storage.addToTrash(
      day("2026-12-20", [entry({ hour: 9, content: "First delete" })])
    );
    await storage.addToTrash(
      day("2026-12-19", [
        entry({ date: "2026-12-19", hour: 8, content: "Yesterday" }),
      ])
    );
    await storage.addToTrash(
      day("2026-12-20", [entry({ hour: 9, content: "Second delete" })])
    );

    const items = await storage.getTrashItems();
    assert.deepEqual(
      items.map((item) => item.day.date),
      ["2026-12-20", "2026-12-19"]
    );
    assert.equal(items[0]?.day.entries[0]?.content, "Second delete");
  });

  test("drops expired items and persists the cleanup", async () => {
    const storage = new TrashStorage();
    store.set(
      TRASH_KEY,
      JSON.stringify([
        trashItem("2026-12-20"),
        trashItem("2026-12-19", { expiresAt: "2020-01-01T00:00:00.000Z" }),
      ])
    );

    const items = await storage.getTrashItems();

    assert.deepEqual(
      items.map((item) => item.day.date),
      ["2026-12-20"]
    );
    assert.deepEqual(JSON.parse(store.get(TRASH_KEY) ?? "[]"), items);
  });

  test("returns an empty list for missing, malformed, or non-array trash data", async () => {
    const storage = new TrashStorage();

    assert.deepEqual(await storage.getTrashItems(), []);

    store.set(TRASH_KEY, "{not json");
    assert.deepEqual(await storage.getTrashItems(), []);

    store.set(TRASH_KEY, JSON.stringify({ day: { date: "2026-12-20" } }));
    assert.deepEqual(await storage.getTrashItems(), []);
  });

  test("restores a trashed day and removes it from trash", async () => {
    const storage = new TrashStorage();
    const deleted = day("2026-12-20");
    await storage.addToTrash(deleted);
    await storage.addToTrash(
      day("2026-12-19", [
        entry({ date: "2026-12-19", hour: 8, content: "Keep" }),
      ])
    );

    assert.deepEqual(await storage.restoreFromTrash("2026-12-20"), deleted);
    assert.equal(await storage.restoreFromTrash("2026-12-18"), null);
    assert.deepEqual(
      (await storage.getTrashItems()).map((item) => item.day.date),
      ["2026-12-19"]
    );
  });

  test("permanently deletes one date and can empty the rest", async () => {
    const storage = new TrashStorage();
    await storage.addToTrash(day("2026-12-20"));
    await storage.addToTrash(
      day("2026-12-19", [
        entry({ date: "2026-12-19", hour: 8, content: "Keep" }),
      ])
    );

    await storage.permanentlyDelete("2026-12-20");
    assert.deepEqual(
      (await storage.getTrashItems()).map((item) => item.day.date),
      ["2026-12-19"]
    );

    await storage.emptyTrash();
    assert.equal(store.has(TRASH_KEY), false);
    assert.equal(await storage.getTrashCount(), 0);
  });

  test("restores a missing entry in hour order without duplicating", async () => {
    const storage = new TrashStorage();
    store.set(
      "journal:2026-12-20",
      JSON.stringify([entry({ hour: 14, content: "Afternoon note" })])
    );

    await storage.restoreEntryToStorage(
      entry({ hour: 9, content: "Morning note" })
    );
    await storage.restoreEntryToStorage(
      entry({ hour: 9, content: "Ignored duplicate" })
    );

    assert.deepEqual(JSON.parse(store.get("journal:2026-12-20") ?? "[]"), [
      entry({ hour: 9, content: "Morning note" }),
      entry({ hour: 14, content: "Afternoon note" }),
    ]);
  });

  test("restores onto a day whose stored JSON is malformed or not an array", async () => {
    const storage = new TrashStorage();
    const restored = entry({ hour: 9, content: "Recovered note" });

    store.set("journal:2026-12-20", "{not json");
    await storage.restoreEntryToStorage(restored);
    assert.deepEqual(JSON.parse(store.get("journal:2026-12-20") ?? "[]"), [
      restored,
    ]);

    store.set("journal:2026-12-20", JSON.stringify({ hour: 9 }));
    await storage.restoreEntryToStorage(restored);
    assert.deepEqual(JSON.parse(store.get("journal:2026-12-20") ?? "[]"), [
      restored,
    ]);
  });

  test("returns empty reads and skips writes when window is missing", async () => {
    Reflect.deleteProperty(globalThis, "window");
    const storage = new TrashStorage();

    assert.deepEqual(await storage.getTrashItems(), []);
    await storage.addToTrash(day("2026-12-20"));
    assert.equal(store.has(TRASH_KEY), false);
    assert.equal(await storage.restoreFromTrash("2026-12-20"), null);
    await storage.restoreEntryToStorage(entry({ hour: 9, content: "Nope" }));
    assert.equal(store.has("journal:2026-12-20"), false);
  });
});
