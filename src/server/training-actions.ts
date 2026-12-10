"use server";

import { z } from "zod";
import type { InvalidInput } from "@/domain/game";
import type { FindOpponentResult, OpponentFilter } from "@/domain/training/opponent";
import { invalidInput } from "./action-input";
import { rulesSchema } from "./match-service";
import { requireSession } from "./request";
import { findOpponent } from "./training-service";

const filterSchema = z.object({ rules: rulesSchema, maxAverage: z.number().int().min(20).max(180).nullable() });

export async function findOpponentAction(filter: OpponentFilter): Promise<FindOpponentResult | InvalidInput> {
  const { deps } = await requireSession();
  const parsed = filterSchema.safeParse(filter);
  return parsed.success ? findOpponent(deps, parsed.data) : invalidInput;
}
