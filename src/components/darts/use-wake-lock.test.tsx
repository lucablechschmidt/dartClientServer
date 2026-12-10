import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWakeLock } from "./use-wake-lock";

/** Minimal WakeLockSentinel stub. */
function fakeSentinel() {
  const sentinel = {
    released: false,
    release: vi.fn(() => {
      sentinel.released = true;
      return Promise.resolve();
    }),
  };
  return sentinel;
}

let sentinels: ReturnType<typeof fakeSentinel>[];
const request = vi.fn();

beforeEach(() => {
  sentinels = [];
  request.mockReset();
  request.mockImplementation(() => {
    const sentinel = fakeSentinel();
    sentinels.push(sentinel);
    return Promise.resolve(sentinel);
  });
  Object.defineProperty(navigator, "wakeLock", { value: { request }, configurable: true });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "wakeLock");
  Reflect.deleteProperty(document, "visibilityState");
});

/** Lets the pending request resolve. */
const settle = () => act(() => Promise.resolve());

async function visibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
  await settle();
}

describe("useWakeLock", () => {
  it("holds a screen lock while active and releases it on unmount", async () => {
    const { unmount } = renderHook(() => useWakeLock(true));
    await settle();
    expect(request).toHaveBeenCalledExactlyOnceWith("screen");
    unmount();
    expect(sentinels[0].release).toHaveBeenCalledOnce();
  });

  it("releases the lock when the game is over", async () => {
    const { rerender } = renderHook(({ active }) => useWakeLock(active), { initialProps: { active: true } });
    await settle();
    rerender({ active: false });
    expect(sentinels[0].released).toBe(true);
    await visibility("visible");
    expect(request).toHaveBeenCalledOnce();
  });

  it("requests the lock again after the browser dropped it in the background", async () => {
    renderHook(() => useWakeLock(true));
    await settle();
    sentinels[0].released = true; // what the browser does when the page is hidden
    await visibility("hidden");
    expect(request).toHaveBeenCalledOnce();
    await visibility("visible");
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("does not request a second lock while one is held", async () => {
    renderHook(() => useWakeLock(true));
    await settle();
    await visibility("visible");
    expect(request).toHaveBeenCalledOnce();
  });

  it("releases a lock that arrives after unmount", async () => {
    const { unmount } = renderHook(() => useWakeLock(true));
    unmount();
    await settle();
    expect(sentinels[0].release).toHaveBeenCalledOnce();
  });

  it("tries again on the next return when the request was refused", async () => {
    request.mockImplementationOnce(() => Promise.reject(new DOMException("low power", "NotAllowedError")));
    renderHook(() => useWakeLock(true));
    await settle();
    await visibility("visible");
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("does nothing when inactive", async () => {
    renderHook(() => useWakeLock(false));
    await settle();
    expect(request).not.toHaveBeenCalled();
  });

  it("does nothing in a browser without the API", () => {
    Reflect.deleteProperty(navigator, "wakeLock");
    expect(() => renderHook(() => useWakeLock(true))).not.toThrow();
  });
});
