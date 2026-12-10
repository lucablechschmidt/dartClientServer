import { describe, expect, it } from "vitest";
import { CHECKOUT_RESTS } from "../checkouts";
import type { Dart } from "../game/types";
import { applyDart, currentFinish, drawTarget, newCheckoutTraining, summaryOf, undoDart, type CheckoutTraining } from "./checkouts";

const S = (field: number): Dart => ({ field, type: "single" });
const D = (field: number): Dart => ({ field, type: "double" });
const MISS = S(0);

/** A random source that hands out the indexes of the given finishes, in this order. */
function targets(...rests: number[]) {
  let i = 0;
  let previous: number | null = null;
  return (n: number) => {
    const rest = rests[i++] ?? 2;
    const pool = CHECKOUT_RESTS.filter((r) => r !== previous);
    expect(pool).toHaveLength(n);
    previous = rest;
    return pool.indexOf(rest);
  };
}

function throwAll(t: CheckoutTraining, random: (n: number) => number, ...darts: Dart[]): CheckoutTraining {
  return darts.reduce((state, dart) => applyDart(state, dart, random), t);
}

const nine = Array.from({ length: 9 }, () => MISS);

describe("checkout training", () => {
  it("draws a finish from the checkout table, never the same twice in a row", () => {
    expect(drawTarget(null, () => 0)).toBe(CHECKOUT_RESTS[0]);
    for (let i = 0; i < CHECKOUT_RESTS.length - 1; i++) expect(drawTarget(40, () => i)).not.toBe(40);
  });

  it("starts with one finish, nothing thrown", () => {
    const t = newCheckoutTraining(targets(40));
    expect(currentFinish(t)).toMatchObject({ target: 40, index: 0, visitNo: 1 });
    expect(summaryOf(t)).toEqual({ attempted: 0, made: 0, highest: null, missed: [], last: null });
  });

  it("a checkout ends the finish at once and the next one is there", () => {
    const random = targets(40, 32);
    const t = throwAll(newCheckoutTraining(random), random, D(20));
    expect(currentFinish(t)).toMatchObject({ target: 32, index: 1, visitNo: 1 });
    expect(summaryOf(t)).toEqual({ attempted: 1, made: 1, highest: 40, missed: [], last: { target: 40, made: true, darts: 1 } });
  });

  it("is missed after the third visit without a checkout", () => {
    const random = targets(40, 32);
    const eight = throwAll(newCheckoutTraining(random), random, ...nine.slice(1));
    expect(currentFinish(eight)).toMatchObject({ target: 40, visitNo: 3 });
    const t = applyDart(eight, MISS, random);
    expect(currentFinish(t)).toMatchObject({ target: 32, index: 1, visitNo: 1 });
    expect(summaryOf(t)).toMatchObject({ attempted: 1, made: 0, highest: null, missed: [40], last: { made: false, darts: 9 } });
  });

  it("a bust scores nothing and uses up the visit", () => {
    const random = targets(40);
    const t = throwAll(newCheckoutTraining(random), random, S(20), S(20));
    const finish = currentFinish(t);
    expect(finish).toMatchObject({ target: 40, visitNo: 2 });
    expect(finish.leg.visits[0].isBust).toBe(true);
  });

  it("is double out", () => {
    const random = targets(20);
    const t = applyDart(newCheckoutTraining(random), S(20), random);
    expect(currentFinish(t).leg.visits[0].isBust).toBe(true);
  });

  it("counts the highest finish made", () => {
    const random = targets(40, 32, 50);
    const t = throwAll(newCheckoutTraining(random), random, D(20), D(16));
    expect(summaryOf(t)).toMatchObject({ attempted: 2, made: 2, highest: 40 });
  });

  it("undo takes back one dart", () => {
    const random = targets(40);
    const t = throwAll(newCheckoutTraining(random), random, S(1), S(2));
    expect(currentFinish(undoDart(t)).leg.visits[0].darts).toEqual([S(1)]);
  });

  it("undo goes back into the previous finish and keeps the next one that was drawn", () => {
    const random = targets(40, 32);
    const t = applyDart(newCheckoutTraining(random), D(20), random);
    const back = undoDart(t);
    expect(currentFinish(back)).toMatchObject({ target: 40, index: 0 });
    expect(summaryOf(back).attempted).toBe(0);
    // no further draw: the random source would be asked for a third finish
    const again = applyDart(back, D(20), () => {
      throw new Error("drew again");
    });
    expect(currentFinish(again).target).toBe(32);
  });

  it("undo with nothing thrown changes nothing", () => {
    const t = newCheckoutTraining(targets(40));
    expect(undoDart(t)).toBe(t);
  });

  it("ignores a dart that does not exist", () => {
    const random = targets(40);
    const t = newCheckoutTraining(random);
    expect(applyDart(t, { field: 21, type: "single" }, random)).toBe(t);
  });
});
