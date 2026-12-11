import { describe, expect, it } from "vitest";
import { newMatch, type MatchState } from "../game/match";
import type { Dart, Rules, Visit } from "../game/types";
import {
  applyDart,
  chooseStarter,
  legOf,
  matchOf,
  ME,
  newOpponentTraining,
  opponentCandidates,
  opponentDue,
  OPPONENT,
  shuffleVisits,
  throwOpponent,
  undoDart,
  type Opponent,
  type OpponentTraining,
  type PastMatch,
} from "./opponent";

const T = (field: number): Dart => ({ field, type: "triple" });
const S = (field: number): Dart => ({ field, type: "single" });
const MISS = S(0);
const visit = (playerId: string, ...darts: Dart[]): Visit => ({ playerId, darts, isBust: false });
const rules: Rules = { startScore: 301, inRule: "single", outRule: "single" };
/** 180, then 121 to finish: 6 darts, average 150.5. */
const winning = (p: string) => [visit(p, T(20), T(20), T(20)), visit(p, T(20), T(20), S(1))];
const missing = (p: string) => visit(p, MISS, MISS, MISS);

function past(over: Partial<PastMatch> = {}, state: Partial<MatchState> = {}): PastMatch {
  const base = newMatch(["a", "b"], rules, { legsToWinSet: 1, setsToWinMatch: 1 });
  const [first, second] = winning("a");
  return {
    mode: "x01",
    playedAt: 1000,
    players: [
      { id: "a", name: "Anna", isGuest: false },
      { id: "b", name: "Ben", isGuest: false },
    ],
    state: { ...base, legs: [{ ...base.legs[0], visits: [first, missing("b"), second] }], ...state },
    ...over,
  };
}
const filter = { rules, maxAverage: null };

describe("opponent candidates", () => {
  it("is the winner's leg: name, date, average, darts and their visits without ids", () => {
    expect(opponentCandidates([past()], filter)).toEqual([
      { name: "Anna", playedAt: 1000, average: 150.5, darts: 6, visits: winning("a").map(({ darts, isBust }) => ({ darts, isBust })) },
    ]);
  });

  it("only X01 with the same start score and in/out rules", () => {
    expect(opponentCandidates([past({ mode: "elimination" })], filter)).toEqual([]);
    for (const other of [{ startScore: 501 }, { inRule: "double" as const }, { outRule: "double" as const }]) {
      expect(opponentCandidates([past()], { ...filter, rules: { ...rules, ...other } })).toEqual([]);
    }
  });

  it("leaves out matches with a guest", () => {
    const m = past();
    m.players[1].isGuest = true;
    expect(opponentCandidates([m], filter)).toEqual([]);
  });

  it("takes legs up to the maximum average", () => {
    expect(opponentCandidates([past()], { rules, maxAverage: 150 })).toEqual([]);
    expect(opponentCandidates([past()], { rules, maxAverage: 151 })).toHaveLength(1);
  });

  it("only legs the winner of the match checked out", () => {
    const base = past().state.legs[0];
    const byB = { ...base, visits: [missing("a"), winning("b")[0], missing("a"), winning("b")[1]] };
    const cutShort = { ...base, visits: [winning("a")[0]] };
    const found = opponentCandidates([past({}, { format: { legsToWinSet: 2, setsToWinMatch: 1 }, legs: [base, byB, base] })], filter);
    expect(found.map((o) => o.name)).toEqual(["Anna", "Anna"]);
    // declared winner (tournament): their unfinished leg is no candidate
    expect(opponentCandidates([past({}, { legs: [cutShort], decidedWinner: "a" })], filter)).toEqual([]);
  });
});

describe("shuffling the opponent's visits", () => {
  const scored = (...darts: Dart[]) => ({ darts, isBust: false });
  const [one, two, three, four, five] = [1, 2, 3, 4, 5].map((n) => scored(S(n), MISS, MISS));
  const none = scored(MISS, MISS, MISS);
  const bust = { darts: [T(20)], isBust: true };
  const finish = scored(T(20));
  /** Always draws the first: [a, b, c] becomes [b, c, a]. */
  const first = () => 0;

  it("mixes everything before the finish", () => {
    expect(shuffleVisits([one, two, three, finish], "single", first)).toEqual([two, three, one, finish]);
  });

  it("keeps busts in place and mixes only between them, so each happens at the same rest", () => {
    expect(shuffleVisits([one, two, bust, three, four, five, finish], "single", first)).toEqual([
      two,
      one,
      bust,
      four,
      five,
      three,
      finish,
    ]);
  });

  it("with double or triple in, leaves everything up to the first points as it was", () => {
    for (const inRule of ["double", "triple"] as const) {
      expect(shuffleVisits([none, bust, one, two, three, finish], inRule, first)).toEqual([none, bust, one, three, two, finish]);
    }
  });

  it("changes nothing when there is nothing between", () => {
    expect(shuffleVisits([finish], "single", first)).toEqual([finish]);
    expect(shuffleVisits([none, finish], "double", first)).toEqual([none, finish]);
  });
});

const opponent: Opponent = {
  name: "Anna",
  playedAt: 1000,
  average: 150.5,
  darts: 6,
  visits: winning("a").map(({ darts, isBust }) => ({ darts, isBust })),
};
const start = () => newOpponentTraining(opponent, filter);
const throwAll = (t: OpponentTraining, ...darts: Dart[]) => darts.reduce(applyDart, t);

describe("playing against the opponent", () => {
  it("I start; after my visit the opponent is due and takes no dart of mine", () => {
    const t = throwAll(start(), S(20), S(20), S(20));
    expect(opponentDue(start())).toBe(false);
    expect(opponentDue(t)).toBe(true);
    expect(applyDart(t, S(1))).toBe(t);
  });

  it("the opponent throws the stored visits in order and wins with the last", () => {
    let t = throwOpponent(throwAll(start(), MISS, MISS, MISS));
    expect(legOf(t).visits.map((v) => v.playerId)).toEqual([ME, OPPONENT]);
    t = throwOpponent(throwAll(t, MISS, MISS, MISS));
    expect(matchOf(t).legs[0].visits.at(-1)).toEqual({ ...winning(OPPONENT)[1], isBust: false });
    expect(opponentDue(t)).toBe(false);
    expect(applyDart(t, S(1))).toBe(t);
  });

  it("throwOpponent does nothing on my turn", () => {
    const t = start();
    expect(throwOpponent(t)).toBe(t);
  });

  it("the opponent may start, chosen before the first dart only", () => {
    const theirs = chooseStarter(start(), OPPONENT);
    expect(opponentDue(theirs)).toBe(true);
    expect(chooseStarter(theirs, ME).starter).toBe(ME);
    const thrown = throwOpponent(theirs);
    expect(chooseStarter(thrown, ME)).toBe(thrown);
    const mine = applyDart(start(), S(1));
    expect(chooseStarter(mine, OPPONENT)).toBe(mine);
  });

  it("undo takes my last dart and the opponent's visit after it; they throw the same again", () => {
    const after = throwOpponent(throwAll(start(), S(1), S(2), S(3)));
    const back = undoDart(after);
    expect(legOf(back).visits).toEqual([visit(ME, S(1), S(2))]);
    expect(throwOpponent(applyDart(back, S(3)))).toEqual(after);
  });

  it("undo keeps the opponent's opening visit and does nothing before my first dart", () => {
    const opened = throwOpponent(chooseStarter(start(), OPPONENT));
    expect(undoDart(opened)).toBe(opened);
    const back = undoDart(applyDart(opened, S(5)));
    expect(legOf(back).visits.map((v) => v.playerId)).toEqual([OPPONENT]);
  });

  it("I can win, and undo that", () => {
    let t = throwAll(start(), T(20), T(20), T(20));
    t = throwAll(throwOpponent(t), T(20), T(20), S(1));
    expect(opponentDue(t)).toBe(false);
    expect(legOf(undoDart(t)).visits.at(-1)?.darts).toEqual([T(20), T(20)]);
  });
});
