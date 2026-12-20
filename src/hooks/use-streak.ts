"use client";

import { useState, useEffect, useCallback } from "react";

import { useStorage } from "@/hooks/use-storage";
import { formatDate } from "@/lib/utils/date";
import { calculateCurrentStreak } from "@/lib/utils/streak";

interface StreakData {
  currentStreak: number;
  isFirstEntryToday: boolean;
  hasShownCelebration: boolean;
}

const STORAGE_KEY = "streak:celebration";

export function useStreak() {
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreak: 0,
    isFirstEntryToday: false,
    hasShownCelebration: false,
  });
  const [loaded, setLoaded] = useState(false);
  const { storage, isLoading: storageLoading } = useStorage();

  useEffect(() => {
    if (storageLoading) return;

    async function loadStreak() {
      const allDays = await storage.getAllDays();
      const today = formatDate(new Date());

      const datesWithEntries = allDays
        .filter((day) => day.entries.some((e) => e.content.trim().length > 0))
        .map((day) => day.date);
      const currentStreak = calculateCurrentStreak(datesWithEntries, today);

      const celebrationData = localStorage.getItem(STORAGE_KEY);
      let hasShownCelebration = false;
      if (celebrationData) {
        try {
          const parsed = JSON.parse(celebrationData) as {
            date: string;
            shown: boolean;
          };
          if (parsed.date === today) {
            hasShownCelebration = parsed.shown;
          }
        } catch {
          // ignore
        }
      }

      const todayEntries = allDays.find((day) => day.date === today);
      const hasEntriesToday =
        todayEntries?.entries.some((e) => e.content.trim().length > 0) ?? false;
      const isFirstEntryToday = !hasEntriesToday && !hasShownCelebration;

      setStreakData({ currentStreak, isFirstEntryToday, hasShownCelebration });
      setLoaded(true);
    }

    loadStreak();
  }, [storage, storageLoading]);

  const markCelebrationShown = useCallback(() => {
    const today = formatDate(new Date());
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ date: today, shown: true })
    );
    setStreakData((prev) => ({
      ...prev,
      hasShownCelebration: true,
      isFirstEntryToday: false,
    }));
  }, []);

  return {
    ...streakData,
    markCelebrationShown,
    loaded,
  };
}
