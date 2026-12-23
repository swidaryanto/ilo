"use client";

import { IconDownload } from "@tabler/icons-react";
import * as React from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useStorage } from "@/hooks/use-storage";
import {
  buildJournalJsonExport,
  buildJournalTextExport,
  journalExportFilename,
} from "@/lib/utils/export";

type ExportFormat = "txt" | "json";

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ExportButton() {
  const { storage } = useStorage();
  const [open, setOpen] = React.useState(false);

  const handleExport = async (format: ExportFormat) => {
    const allDays = await storage.getAllDays();

    if (allDays.length === 0) {
      alert("No journal entries to export.");
      return;
    }

    const exportedAt = new Date();

    if (format === "json") {
      downloadFile(
        buildJournalJsonExport(allDays, exportedAt),
        journalExportFilename(exportedAt, "json"),
        "application/json"
      );
      setOpen(false);
      return;
    }

    downloadFile(
      buildJournalTextExport(allDays, exportedAt),
      journalExportFilename(exportedAt, "txt"),
      "text/plain"
    );
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label="Export journal">
        <div className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-foreground/80 transition-all hover:bg-accent/50">
          <IconDownload className="h-[1.15rem] w-[1.15rem]" />
          <span className="sr-only">Export journal</span>
        </div>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={8}
        className="w-48 gap-1 rounded-xl p-1"
      >
        <button
          type="button"
          onClick={() => void handleExport("txt")}
          className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
        >
          Download as TXT
        </button>
        <button
          type="button"
          onClick={() => void handleExport("json")}
          className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
        >
          Download as JSON
        </button>
      </PopoverContent>
    </Popover>
  );
}
