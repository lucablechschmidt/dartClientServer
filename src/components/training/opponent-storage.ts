import type { OpponentTraining } from "@/domain/training/opponent";

/** The training against a random player on this device; `aborted` shows who it was. */
export type StoredOpponent = { training: OpponentTraining; aborted: boolean };

export const opponentKey = (playerId: string) => `darts:training:random-player:${playerId}`;

/** What is read back from the device may be anything. */
type Unchecked = { aborted?: unknown; training?: { filter?: { rules?: unknown }; opponent?: { visits?: unknown }; own?: unknown } } | null;

export function isStoredOpponent(value: unknown): value is StoredOpponent {
  const v = value as Unchecked;
  const t = v?.training;
  return typeof v?.aborted === "boolean" && Boolean(t?.filter?.rules) && Array.isArray(t?.opponent?.visits) && Array.isArray(t.own);
}
