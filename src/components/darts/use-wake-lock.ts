"use client";

import { useEffect } from "react";

/** A failed release leaves nothing to do: the browser drops the lock with the page anyway. */
const release = (lock: WakeLockSentinel) => lock.release().catch(() => undefined);

/**
 * Keeps the screen on while `active` (Screen Wake Lock API), so the phone does not lock between two
 * visits. The browser drops the lock whenever the page is hidden, so it is requested again once the
 * page is visible. Best effort: browsers without the API, or refusing it (iOS in Low Power Mode),
 * just keep their normal auto-lock.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let requesting = false;
    let stopped = false;
    const acquire = async () => {
      if (requesting || document.visibilityState !== "visible" || (lock && !lock.released)) return;
      requesting = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        // the game ended or the screen was left while the request was running
        if (stopped) void release(next);
        else lock = next;
      } catch {
        // refused (Low Power Mode, low battery): the next return to the page tries again
      } finally {
        requesting = false;
      }
    };
    const onVisibility = () => void acquire();
    void acquire();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisibility);
      if (lock) void release(lock);
    };
  }, [active]);
}
