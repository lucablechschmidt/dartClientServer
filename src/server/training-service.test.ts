import { describe, expect, it } from "vitest";
import type { Dart, Visit } from "@/domain/game";
import { findOpponent } from "./training-service";
import { memoryDeps, sqliteDeps } from "./testing";

const T20: Dart = { field: 20, type: "triple" };
const S1: Dart = { field: 1, type: "single" };
const visit = (playerId: string, ...darts: Dart[]): Visit => ({ playerId, darts, isBust: false });
const rules = { startScore: 301, inRule: "single", outRule: "single" } as const;

describe.each([
  ["memory", () => memoryDeps()],
  ["sqlite", () => sqliteDeps()],
])("training service (%s)", (_name, make) => {
  function setup() {
    const d = make();
    d.players.createPlayer({ id: "a", name: "Anna", createdAt: 1, guestUntil: null });
    d.matches.createMatch({
      mode: "x01",
      id: "m",
      legId: "l",
      rules,
      playerIds: ["a"],
      starterIndex: 0,
      format: { legsToWinSet: 1, setsToWinMatch: 1 },
      inputMode: "single",
      hostPlayerId: null,
      startedAt: 5,
    });
    d.matches.syncVisits("l", [visit("a", T20, T20, T20), visit("a", T20, T20, S1)], 0, d.newId, 6);
    return d;
  }
  const finish = (d: ReturnType<typeof setup>) => {
    d.matches.setMatchStatus("m", "finished", 7);
    d.matches.setPlacements("m", { a: 1 });
  };

  it("finds a won leg of a finished match", () => {
    const d = setup();
    finish(d);
    expect(findOpponent(d, { rules, maxAverage: null })).toMatchObject({
      ok: true,
      opponent: { name: "Anna", playedAt: 7, darts: 6, average: 150.5 },
    });
  });

  it("says so when nothing fits: running match, too high an average", () => {
    const d = setup();
    expect(findOpponent(d, { rules, maxAverage: null })).toEqual({ ok: false, reason: "no-opponent" });
    finish(d);
    expect(findOpponent(d, { rules, maxAverage: 60 })).toEqual({ ok: false, reason: "no-opponent" });
  });
});
