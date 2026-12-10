import type { CheckoutTraining } from "@/domain/training/checkouts";

/** The checkout training on this device; `ended` shows the summary. */
export type StoredCheckouts = { training: CheckoutTraining; ended: boolean };

export const checkoutKey = (playerId: string) => `darts:training:checkouts:${playerId}`;

export function isStoredCheckouts(value: unknown): value is StoredCheckouts {
  const v = value as Partial<StoredCheckouts> | null;
  return Boolean(v && typeof v.ended === "boolean" && Array.isArray(v.training?.targets) && Array.isArray(v.training.rounds));
}
