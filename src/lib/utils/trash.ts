export type DatedTrashItem = {
  day: {
    date: string;
  };
};

function trashItemDate(item: unknown): string | null {
  if (typeof item !== "object" || item === null || !("day" in item)) {
    return null;
  }

  const { day } = item;
  if (typeof day !== "object" || day === null || !("date" in day)) {
    return null;
  }

  return typeof day.date === "string" ? day.date : null;
}

/**
 * Keep the first trash item for each journal date.
 * Local trash lists newest items first, so this preserves the latest snapshot.
 */
export function dedupeTrashItemsByDate<T>(items: readonly T[]): T[] {
  const seen = new Set<string>();
  const deduped: T[] = [];

  for (const item of items) {
    const date = trashItemDate(item);
    if (!date || seen.has(date)) {
      continue;
    }

    seen.add(date);
    deduped.push(item);
  }

  return deduped;
}

/**
 * Put `nextItem` at the front of trash and drop any earlier item for that date.
 */
export function replaceTrashItemForDate<T extends DatedTrashItem>(
  items: readonly T[],
  nextItem: T
): T[] {
  return [
    nextItem,
    ...items.filter((item) => trashItemDate(item) !== nextItem.day.date),
  ];
}
