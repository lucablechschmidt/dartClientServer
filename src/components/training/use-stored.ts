"use client";

import { useCallback, useMemo } from "react";
import { readSetting, useSetting, writeSetting } from "@/components/ui/local-setting";

/** What could not be written (blocked storage): the training still runs, it just does not survive a reload. */
const unsaved = new Map<string, string | null>();

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * A training's state in localStorage (m15-plan §1: nothing is stored on the server). `undefined` until
 * the device's storage is read (server render, hydration), `null` when there is nothing usable.
 */
export function useStored<T>(key: string, isValid: (value: unknown) => value is T): [T | null | undefined, (value: T | null) => void] {
  const raw = useSetting<string | null | undefined>(key, (stored) => (unsaved.has(key) ? unsaved.get(key) : stored), undefined);
  const value = useMemo(() => {
    if (raw === undefined) return undefined;
    const parsed = raw === null ? null : parseJson(raw);
    return isValid(parsed) ? parsed : null;
  }, [raw, isValid]);
  const save = useCallback(
    (next: T | null) => {
      const text = next === null ? null : JSON.stringify(next);
      unsaved.set(key, text);
      writeSetting(key, text);
      if (readSetting(key) === text) unsaved.delete(key);
    },
    [key],
  );
  return [value, save];
}
