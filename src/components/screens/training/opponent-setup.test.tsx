import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { opponentKey, type StoredOpponent } from "@/components/training/opponent-storage";
import { applyDart, newOpponentTraining, type Opponent } from "@/domain/training/opponent";
import { de } from "@/i18n/de";
import { OpponentSetup } from "./opponent-setup";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));

const t = de.training.randomPlayer;
const T20 = { field: 20, type: "triple" } as const;
const anna: Opponent = { name: "Anna", playedAt: 0, average: 180, darts: 3, visits: [{ darts: [T20, T20, T20], isBust: false }] };
const training = newOpponentTraining(anna, { rules: { startScore: 301, inRule: "single", outRule: "single" }, maxAverage: null });

const show = (stored?: StoredOpponent) => {
  if (stored) localStorage.setItem(opponentKey("p1"), JSON.stringify(stored));
  render(<OpponentSetup playerId="p1" texts={de.training} setupTexts={de.newGame} back={de.ui.back} onFind={vi.fn()} />);
};
const resume = () => screen.queryByRole("link", { name: new RegExp(t.resume) });

beforeEach(() => {
  localStorage.clear();
});

describe("OpponentSetup", () => {
  it("offers to go on with a running training, with both rests", () => {
    show({ training: applyDart(training, T20), aborted: false });
    expect(resume()).toHaveAttribute("href", "/training/random-player/play");
    expect(resume()).toHaveTextContent("301 · Rest 241 · Bot 301");
  });

  it("offers nothing without a training", () => {
    show();
    expect(resume()).toBeNull();
  });

  it("offers nothing after the training was aborted", () => {
    show({ training, aborted: true });
    expect(resume()).toBeNull();
  });

  it("offers nothing once the leg is over", () => {
    // the opponent starts and finishes 180 of 180 with the first visit
    const short = newOpponentTraining(anna, { rules: { startScore: 180, inRule: "single", outRule: "single" }, maxAverage: null });
    show({ training: { ...short, starter: "opponent", thrown: 1 }, aborted: false });
    expect(resume()).toBeNull();
  });
});
