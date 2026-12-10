"use client";

import { useEffect, useRef } from "react";

/**
 * Set before a training screen removes its state and navigates away, so it does not react to the empty
 * storage in between. Reset when the page is hidden or unmounted: Next keeps a left page alive.
 */
export function useLeaving() {
  const leaving = useRef(false);
  useEffect(
    () => () => {
      leaving.current = false;
    },
    [],
  );
  return leaving;
}
