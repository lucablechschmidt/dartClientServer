import { randomIntFrom } from "@/domain/tournament";
import { opponentCandidates, type FindOpponentResult, type OpponentFilter } from "@/domain/training/opponent";
import type { Deps } from "./deps";
import { shownName } from "./player-names";

/** Training (M15) only reads: one random opponent out of all legs that fit; own ones included. */
export function findOpponent(deps: Deps, filter: OpponentFilter): FindOpponentResult {
  const past = deps.matches.listFinishedMatches(null).map((m) => ({
    mode: m.mode,
    playedAt: m.finishedAt ?? m.startedAt,
    players: m.players.map((p) => ({ id: p.id, name: shownName(p), isGuest: p.guestUntil !== null })),
    state: m.state,
  }));
  const candidates = opponentCandidates(past, filter);
  if (candidates.length === 0) return { ok: false, reason: "no-opponent" };
  return { ok: true, opponent: candidates[randomIntFrom(deps.random)(candidates.length)] };
}
