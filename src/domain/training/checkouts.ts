import { CHECKOUT_RESTS } from "../checkouts";
import { newLeg } from "../game/state";
import type { Dart, LegState, Visit } from "../game/types";
import { applyDart as applyX01, undoDart as undoX01 } from "../x01/apply";
import { checkoutOrder, isOpenVisit } from "../x01/selectors";

/**
 * Checkout training (m15-plan §4.1): random finishes, double out, three visits each. Every finish is an
 * X01 leg of one player that starts at the finish, so bust and checkout follow the X01 rules.
 */
export type CheckoutTraining = {
  /** The finishes drawn so far, in order; one more than thrown at once the next one is drawn. */
  targets: number[];
  /** The visits per finish; only finishes with at least one dart have an entry. */
  rounds: Visit[][];
};

export const VISITS_PER_FINISH = 3;
/** The one player of a finish's leg. */
export const TRAINEE = "me";

/** Uniform random integer in [0, n). */
export type RandomInt = (n: number) => number;

/** A finish from the checkout table, never the one just before. */
export function drawTarget(previous: number | null, randomInt: RandomInt): number {
  const pool = CHECKOUT_RESTS.filter((r) => r !== previous);
  return pool[randomInt(pool.length)];
}

export const newCheckoutTraining = (randomInt: RandomInt): CheckoutTraining => ({ targets: [drawTarget(null, randomInt)], rounds: [] });

function legOf(target: number, visits: Visit[]): LegState {
  return { ...newLeg([TRAINEE], { startScore: target, inRule: "single", outRule: "double" }), visits };
}

const isMade = (leg: LegState): boolean => checkoutOrder(leg).length > 0;

/** Checked out, or all visits used up. */
function isOver(leg: LegState): boolean {
  if (isMade(leg)) return true;
  return leg.visits.length >= VISITS_PER_FINISH && !isOpenVisit(leg, leg.visits.length - 1);
}

/** The finish being thrown at: the last one with darts, or the next one once that is over. */
export function currentFinish(t: CheckoutTraining): { index: number; target: number; leg: LegState; visitNo: number } {
  const last = t.rounds.length - 1;
  const index = last >= 0 && !isOver(legOf(t.targets[last], t.rounds[last])) ? last : last + 1;
  const target = t.targets[index];
  const leg = legOf(target, t.rounds.at(index) ?? []);
  const open = leg.visits.length > 0 && isOpenVisit(leg, leg.visits.length - 1);
  return { index, target, leg, visitNo: open ? leg.visits.length : leg.visits.length + 1 };
}

/** A dart at the current finish; when that ends it, the next finish is drawn unless it already was (undo). */
export function applyDart(t: CheckoutTraining, dart: Dart, randomInt: RandomInt): CheckoutTraining {
  const { index, target, leg } = currentFinish(t);
  const r = applyX01(leg, dart);
  if (!r.ok) return t;
  const rounds = [...t.rounds.slice(0, index), r.value.visits];
  const needsNext = isOver(r.value) && t.targets.length === index + 1;
  return { targets: needsNext ? [...t.targets, drawTarget(target, randomInt)] : t.targets, rounds };
}

/** Takes back the last dart, also across into the previous finish; the drawn finishes stay. */
export function undoDart(t: CheckoutTraining): CheckoutTraining {
  const index = t.rounds.length - 1;
  if (index < 0) return t;
  const r = undoX01(legOf(t.targets[index], t.rounds[index]));
  if (!r.ok) return t;
  const before = t.rounds.slice(0, index);
  return { ...t, rounds: r.value.visits.length > 0 ? [...before, r.value.visits] : before };
}

export type FinishResult = { target: number; made: boolean; darts: number };

export type CheckoutSummary = {
  /** Finishes that are over; the one being thrown at does not count. */
  attempted: number;
  made: number;
  highest: number | null;
  missed: number[];
  /** The latest finish that is over, while no dart of the next one is thrown. */
  last: FinishResult | null;
};

export function summaryOf(t: CheckoutTraining): CheckoutSummary {
  const over = t.rounds
    .map((visits, i) => legOf(t.targets[i], visits))
    .filter(isOver)
    .map((leg) => ({ target: leg.rules.startScore, made: isMade(leg), darts: leg.visits.reduce((n, v) => n + v.darts.length, 0) }));
  const made = over.filter((f) => f.made).map((f) => f.target);
  return {
    attempted: over.length,
    made: made.length,
    highest: made.length > 0 ? Math.max(...made) : null,
    missed: over.filter((f) => !f.made).map((f) => f.target),
    last: over.length === t.rounds.length ? (over.at(-1) ?? null) : null,
  };
}
