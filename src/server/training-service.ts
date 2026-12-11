import { randomIntFrom } from "@/domain/tournament";
import { opponentCandidates, shuffleVisits, type FindOpponentResult, type OpponentFilter } from "@/domain/training/opponent";
import type { Deps } from "./deps";
import { shownName } from "./player-names";

/** Training (M15) only reads: one random opponent out of all legs that fit, own ones included, its visits mixed. */
export function findOpponent(deps: Deps, filter: OpponentFilter): FindOpponentResult {
  const past = deps.matches.listFinishedMatches(null).map((m) => ({
    mode: m.mode,
    playedAt: m.finishedAt ?? m.startedAt,
    players: m.players.map((p) => ({ id: p.id, name: shownName(p), isGuest: p.guestUntil !== null })),
    state: m.state,
  }));
  const candidates = opponentCandidates(past, filter);
  if (candidates.length === 0) return { ok: false, reason: "no-opponent" };
  const randomInt = randomIntFrom(deps.random);
  const chosen = candidates[randomInt(candidates.length)];
  return { ok: true, opponent: { ...chosen, visits: shuffleVisits(chosen.visits, filter.rules.inRule, randomInt) } };
}
