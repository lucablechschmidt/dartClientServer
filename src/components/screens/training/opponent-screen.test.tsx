import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { opponentKey } from "@/components/training/opponent-storage";
import { newOpponentTraining, type Opponent } from "@/domain/training/opponent";
import { de } from "@/i18n/de";
import { OPPONENT_DELAY_MS, OpponentScreen } from "./opponent-screen";

const replace = vi.fn();
const router = { push: vi.fn(), replace };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const t = de.training.randomPlayer;
const T20 = { field: 20, type: "triple" } as const;
/** Wins 301 single out in two visits. */
const anna: Opponent = {
  name: "Anna",
  playedAt: 0,
  average: 150.5,
  darts: 6,
  visits: [
    { darts: [T20, T20, T20], isBust: false },
    { darts: [T20, T20, { field: 1, type: "single" }], isBust: false },
  ],
};
const filter = { rules: { startScore: 301, inRule: "single", outRule: "single" }, maxAverage: null } as const;

const show = () => render(<OpponentScreen playerId="p1" playerName="Luca" texts={de.training} game={de.game} onFind={vi.fn()} />);
const key = (name: string) => screen.getByRole("button", { name });
const miss = () => {
  for (let i = 0; i < 3; i++) fireEvent.click(key("0"));
};
const wait = () => {
  act(() => {
    vi.advanceTimersByTime(OPPONENT_DELAY_MS);
  });
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  replace.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("OpponentScreen", () => {
  it("goes back to the setup when there is no training", () => {
    show();
    expect(replace).toHaveBeenCalledWith("/training/random-player");
  });

  it("locks the keypad until the opponent has thrown, and names them only at the end", () => {
    localStorage.setItem(opponentKey("p1"), JSON.stringify({ training: newOpponentTraining(anna, filter), aborted: false }));
    show();
    miss();
    expect(key("0")).toBeDisabled();
    expect(screen.queryByText("Anna")).toBeNull();
    wait();
    expect(key("0")).toBeEnabled();
    expect(screen.getByText("121")).toBeVisible();
    miss();
    wait();
    expect(screen.getByRole("heading", { name: t.lost })).toBeVisible();
    expect(screen.getByText("Anna")).toBeVisible();
  });

  it("giving up shows who it was", () => {
    localStorage.setItem(opponentKey("p1"), JSON.stringify({ training: newOpponentTraining(anna, filter), aborted: false }));
    show();
    fireEvent.click(key(de.game.cancel));
    fireEvent.click(key(t.abortConfirm));
    expect(screen.getByRole("heading", { name: t.aborted })).toBeVisible();
    expect(screen.getByText("Anna")).toBeVisible();
  });
});
