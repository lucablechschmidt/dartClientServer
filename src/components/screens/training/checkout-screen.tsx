"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckoutHint } from "@/components/darts/checkout-hint";
import { DartSlots } from "@/components/darts/dart-slots";
import { Keypad, keypadTexts } from "@/components/darts/keypad";
import { KeypadArea } from "@/components/darts/keypad-area";
import { ScoreGrid } from "@/components/darts/score-grid";
import { useWakeLock } from "@/components/darts/use-wake-lock";
import { checkoutKey, isStoredCheckouts } from "@/components/training/checkout-storage";
import { useLeaving } from "@/components/training/use-leaving";
import { useStored } from "@/components/training/use-stored";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { XmarkCircleIcon } from "@/components/ui/icons";
import { ScreenHeader } from "@/components/ui/screen-header";
import { projectBoard } from "@/domain/game";
import {
  applyDart,
  currentFinish,
  newCheckoutTraining,
  summaryOf,
  TRAINEE,
  undoDart,
  VISITS_PER_FINISH,
  type CheckoutTraining,
  type FinishResult,
} from "@/domain/training/checkouts";
import type { Texts } from "@/i18n/de";
import { CheckoutSummaryView } from "./checkout-summary";

type Props = { playerId: string; texts: Texts["training"]; game: Texts["game"] };

const randomInt = (n: number) => Math.floor(Math.random() * n);

function resultText(last: FinishResult | null, t: Texts["training"]["checkouts"]): string | null {
  if (!last) return null;
  if (!last.made) return t.failed;
  return last.darts === 1 ? t.successOne : t.success.replace("{n}", String(last.darts));
}

/** Checkout training (m15-plan §3.2): starts or continues the one on this device. */
export function CheckoutScreen({ playerId, texts, game }: Props) {
  const t = texts.checkouts;
  const router = useRouter();
  const [stored, save] = useStored(checkoutKey(playerId), isStoredCheckouts);
  const [asking, setAsking] = useState(false);
  const leavingRef = useLeaving();
  useEffect(() => {
    if (stored === null && !leavingRef.current) save({ training: newCheckoutTraining(randomInt), ended: false });
  }, [stored, save, leavingRef]);
  useWakeLock(stored?.ended === false);

  if (!stored) return <div className="score-grid" />;
  const { training, ended } = stored;
  const summary = summaryOf(training);
  const update = (next: CheckoutTraining) => save({ training: next, ended: false });

  const header = (
    <ScreenHeader
      left={
        !ended && (
          <button
            type="button"
            onClick={() => setAsking(true)}
            aria-label={t.quit}
            className="grid min-h-touch min-w-touch place-items-center text-fg"
          >
            <XmarkCircleIcon className="h-8 w-8" />
          </button>
        )
      }
      title={<h1>{t.title}</h1>}
    />
  );

  if (ended) {
    return (
      <ScoreGrid
        header={header}
        body={
          <CheckoutSummaryView
            summary={summary}
            texts={texts}
            onAgain={() => update(newCheckoutTraining(randomInt))}
            onDone={() => {
              leavingRef.current = true;
              save(null);
              router.push("/training");
            }}
          />
        }
      />
    );
  }

  const finish = currentFinish(training);
  const board = projectBoard(finish.leg, { [TRAINEE]: "" });
  const player = board.players[0];
  const route = board.hint?.kind === "checkout" ? t.hint.replace("{route}", board.hint.text) : null;
  const hint = [resultText(summary.last, t), route].filter(Boolean).join(" · ") || null;

  return (
    <>
      <ScoreGrid
        header={header}
        panels={
          <div className="flex h-full flex-col items-center justify-center gap-2 px-3">
            <p className="text-fluid-sm text-fg-muted tabular-nums">
              {t.made.replace("{made}", String(summary.made)).replace("{n}", String(summary.attempted))}
            </p>
            <p className="text-fluid-xl font-bold tabular-nums" aria-label={`${t.rest} ${player.score}`} data-score>
              {player.score}
            </p>
            <p className="text-fluid-sm tabular-nums">
              {t.visit.replace("{n}", String(finish.visitNo)).replace("{max}", String(VISITS_PER_FINISH))}
            </p>
            <DartSlots slots={player.slots} isBust={player.isBust} label={game.visit} />
          </div>
        }
        hint={
          <div className="px-3">
            <CheckoutHint hint={hint} />
          </div>
        }
        keypad={
          <KeypadArea
            keypad={
              <Keypad
                texts={keypadTexts(game)}
                canUndo={training.rounds.length > 0}
                onDart={(dart) => update(applyDart(training, dart, randomInt))}
                onUndo={() => update(undoDart(training))}
              />
            }
            note={null}
          />
        }
      />
      <ConfirmSheet
        open={asking}
        text={t.quitQuestion}
        confirmLabel={t.quitConfirm}
        cancelLabel={game.cancelBack}
        onConfirm={() => {
          setAsking(false);
          save({ training, ended: true });
        }}
        onCancel={() => setAsking(false)}
      />
    </>
  );
}
