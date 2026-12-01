"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "govit_saved_vacancies_v1";
const SYNC_EVENT = "govit-saved-sync";

function readSaved(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeSaved(ids: string[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(SYNC_EVENT));
}

export function useSavedVacancies() {
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    setSavedIds(readSaved());
    const sync = () => setSavedIds(readSaved());
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggleSave = useCallback((id: string) => {
    const current = readSaved();
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    writeSaved(next);
    setSavedIds(next);
  }, []);

  const clearSaved = useCallback(() => {
    writeSaved([]);
    setSavedIds([]);
  }, []);

  const retainValid = useCallback((validIds: Set<string>) => {
    const next = readSaved().filter((id) => validIds.has(id));
    writeSaved(next);
    setSavedIds(next);
  }, []);

  const isSaved = useCallback((id: string) => savedIds.includes(id), [savedIds]);

  return { savedIds, toggleSave, clearSaved, retainValid, isSaved };
}
