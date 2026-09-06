import type { JournalDay } from "../types/journal.ts";

import { formatDate, formatDateDisplay, formatHour } from "./date.ts";

export type JournalExportFormat = "txt" | "json";

export function journalExportFilename(
  exportedAt: Date,
  format: JournalExportFormat
): string {
  return `ilo-journal-${formatDate(exportedAt)}.${format}`;
}

export function buildJournalJsonExport(
  days: readonly JournalDay[],
  exportedAt: Date
): string {
  return JSON.stringify(
    {
      app: "ilo",
      version: 1,
      exportedAt: exportedAt.toISOString(),
      days,
    },
    null,
    2
  );
}

export function buildJournalTextExport(
  days: readonly JournalDay[],
  exportedAt: Date
): string {
  let content = "ilo Journal Export\n";
  content += `Generated on: ${exportedAt.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  })}\n\n`;

  for (const day of days) {
    const entriesWithContent = day.entries.filter(
      (entry) => entry.content.trim().length > 0
    );

    if (entriesWithContent.length === 0) {
      continue;
    }

    content += "--------------------------------------------------\n";
    content += `${formatDateDisplay(day.date)}\n`;
    content += "--------------------------------------------------\n";

    for (const entry of entriesWithContent) {
      content += `${formatHour(entry.hour)} - ${entry.content}\n`;
    }

    content += "\n";
  }

  return content;
}
