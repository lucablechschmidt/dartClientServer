import { currentLeg, matchWinner, type MatchState } from "../game/match";
import { visitScore } from "../game/scoring";
import { newLeg } from "../game/state";
import type { Dart, LegState, ModeId, PlayerId, Rules, Visit } from "../game/types";
import { x01Stats } from "../stats/x01";
import { draw } from "../tournament/schedule";
import { applyDart as applyX01, undoDart as undoX01 } from "../x01/apply";
import { currentPlayer, dartsThrown, isLegFinished, winnerOf } from "../x01/selectors";

/**
 * Training "Random Player" (m15-plan §4.2): one X01 leg against a leg somebody won earlier, whose visits
 * are thrown again, mixed up (`shuffleVisits`). That leg ends with a checkout, so the opponent never runs
 * out of visits.
 */

/** What the opponent has to match: start score and in/out rules, and an upper limit for the leg's average. */
export type OpponentFilter = { rules: Rules; maxAverage: number | null };

/** A finished match as far as the search needs it. */
export type PastMatch = {
  mode: ModeId;
  playedAt: number;
  players: { id: PlayerId; name: string; isGuest: boolean }[];
  state: MatchState;
};

export type FindOpponentResult = { ok: true; opponent: Opponent } | { ok: false; reason: "no-opponent" };

export type ScriptVisit = Pick<Visit, "darts" | "isBust">;

/** The leg to play against; who it was is only shown at the end. */
export type Opponent = { name: string; playedAt: number; average: number; darts: number; visits: ScriptVisit[] };

const sameRules = (a: Rules, b: Rules) => a.startScore === b.startScore && a.inRule === b.inRule && a.outRule === b.outRule;

/** Every leg the winner of a match checked out, in matches without guests that fit the filter. */
export function opponentCandidates(matches: readonly PastMatch[], { rules, maxAverage }: OpponentFilter): Opponent[] {
  return matches.flatMap((m) => {
    if (m.mode !== "x01" || !sameRules(m.state.rules, rules) || m.players.some((p) => p.isGuest)) return [];
    const winner = matchWinner(m.state);
    const name = m.players.find((p) => p.id === winner)?.name;
    if (!winner || name === undefined) return [];
    return m.state.legs
      .filter((leg) => winnerOf(leg) === winner)
      .map((leg) => ({
        name,
        playedAt: m.playedAt,
        average: x01Stats([leg], winner).average,
        darts: dartsThrown(leg, winner),
        visits: leg.visits.filter((v) => v.playerId === winner).map(({ darts, isBust }) => ({ darts, isBust })),
      }))
      .filter((o) => maxAverage === null || o.average <= maxAverage);
  });
}

/**
 * The same visits in another order, so a leg met again plays differently; total, darts and average stay.
 * The finish stays last, and with double or triple in everything up to the first points stays too. Busts
 * keep their place and visits only move between them: each bust still happens at the rest it happened at.
 */
export function shuffleVisits(visits: readonly ScriptVisit[], inRule: Rules["inRule"], randomInt: (n: number) => number): ScriptVisit[] {
  const last = visits.length - 1;
  const opening = inRule === "single" ? 0 : visits.findIndex((v) => visitScore({ playerId: OPPONENT, ...v }) > 0) + 1;
  const fixed = Math.min(opening, last);
  const mixed = visits.slice(0, fixed);
  let between: ScriptVisit[] = [];
  for (const v of visits.slice(fixed, last)) {
    if (v.isBust) {
      mixed.push(...draw(between, randomInt), v);
      between = [];
    } else between.push(v);
  }
  return [...mixed, ...draw(between, randomInt), ...visits.slice(last)];
}

/** The two players of the training leg. */
export const ME = "me";
export const OPPONENT = "opponent";
export type Side = typeof ME | typeof OPPONENT;

export type OpponentTraining = {
  filter: OpponentFilter;
  opponent: Opponent;
  starter: Side;
  /** My visits, the open one included. */
  own: Visit[];
  /** How many of the opponent's visits are on the board. */
  thrown: number;
};

export const newOpponentTraining = (opponent: Opponent, filter: OpponentFilter): OpponentTraining => ({
  filter,
  opponent,
  starter: ME,
  own: [],
  thrown: 0,
});

const SIDES: PlayerId[] = [ME, OPPONENT];

/** The leg so far: the two sides' visits taking turns, from the starter on. */
export function legOf(t: OpponentTraining): LegState {
  let leg = newLeg(SIDES, t.filter.rules, SIDES.indexOf(t.starter));
  let mine = 0;
  let theirs = 0;
  while (!isLegFinished(leg)) {
    const side = currentPlayer(leg);
    // an open visit of mine stays the current player: it is the last one there is
    let next: Visit | undefined;
    if (side === ME) next = t.own.at(mine++);
    else if (theirs < t.thrown) next = { playerId: OPPONENT, ...t.opponent.visits[theirs++] };
    if (!next) break;
    leg = { ...leg, visits: [...leg.visits, next] };
  }
  return leg;
}

/** The leg as a match of one leg, for the scoring screen. */
export function matchOf(t: OpponentTraining): MatchState {
  const leg = legOf(t);
  return {
    mode: "x01",
    players: SIDES,
    rules: leg.rules,
    format: { legsToWinSet: 1, setsToWinMatch: 1 },
    legs: [leg],
    decidedWinner: null,
  };
}

/** The opponent's visit is the next thing to happen. */
export function opponentDue(t: OpponentTraining): boolean {
  const leg = legOf(t);
  return !isLegFinished(leg) && currentPlayer(leg) === OPPONENT;
}

export const throwOpponent = (t: OpponentTraining): OpponentTraining => (opponentDue(t) ? { ...t, thrown: t.thrown + 1 } : t);

/** Who starts, only before the first dart of either side. */
export function chooseStarter(t: OpponentTraining, starter: PlayerId): OpponentTraining {
  if (t.own.length > 0 || t.thrown > 0 || (starter !== ME && starter !== OPPONENT)) return t;
  return { ...t, starter };
}

/** A dart of mine; unchanged when it is not my turn or the leg is over. */
export function applyDart(t: OpponentTraining, dart: Dart): OpponentTraining {
  const leg = legOf(t);
  if (isLegFinished(leg) || currentPlayer(leg) !== ME) return t;
  const r = applyX01(leg, dart);
  return r.ok ? { ...t, own: r.value.visits.filter((v) => v.playerId === ME) } : t;
}

/** Takes back my last dart; what the opponent threw after it goes too and is thrown the same again. */
export function undoDart(t: OpponentTraining): OpponentTraining {
  const leg = currentLeg(matchOf(t));
  const last = leg.visits.map((v) => v.playerId).lastIndexOf(ME);
  if (last < 0) return t;
  const r = undoX01({ ...leg, visits: leg.visits.slice(0, last + 1) });
  if (!r.ok) return t;
  const of = (side: Side) => r.value.visits.filter((v) => v.playerId === side);
  return { ...t, own: of(ME), thrown: of(OPPONENT).length };
}
