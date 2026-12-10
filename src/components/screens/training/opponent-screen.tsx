"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Keypad, keypadTexts } from "@/components/darts/keypad";
import { ScoreGrid } from "@/components/darts/score-grid";
import { useMaximumSound } from "@/components/darts/use-maximum-sound";
import { useWakeLock } from "@/components/darts/use-wake-lock";
import { headerTitle, ScoreboardHeader } from "@/components/screens/scoreboard-header";
import { StandardBoard } from "@/components/screens/standard-board";
import { isStoredOpponent, opponentKey, type StoredOpponent } from "@/components/training/opponent-storage";
import { useLeaving } from "@/components/training/use-leaving";
import { useStored } from "@/components/training/use-stored";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { useAsyncAction } from "@/components/ui/use-async-action";
import { projectMatch, type InvalidInput } from "@/domain/game";
import {
  applyDart,
  chooseStarter,
  matchOf,
  ME,
  newOpponentTraining,
  OPPONENT,
  opponentDue,
  throwOpponent,
  undoDart,
  type FindOpponentResult,
  type OpponentFilter,
  type OpponentTraining,
} from "@/domain/training/opponent";
import type { Texts } from "@/i18n/de";
import { OpponentReveal } from "./opponent-reveal";

/** How long the opponent "walks to the board" before the visit shows. */
export const OPPONENT_DELAY_MS = 500;

type Props = {
  playerId: string;
  playerName: string;
  texts: Texts["training"];
  game: Texts["game"];
  onFind: (filter: OpponentFilter) => Promise<FindOpponentResult | InvalidInput>;
};

/** The running training against a random player; without one, back to the setup. */
export function OpponentScreen(props: Props) {
  const router = useRouter();
  const [stored, save] = useStored(opponentKey(props.playerId), isStoredOpponent);
  const leavingRef = useLeaving();
  useEffect(() => {
    if (stored === null && !leavingRef.current) router.replace("/training/random-player");
  }, [stored, router, leavingRef]);

  if (!stored) return <div className="score-grid" />;
  return (
    <OpponentGame
      {...props}
      stored={stored}
      save={save}
      onDone={() => {
        leavingRef.current = true;
        save(null);
        router.push("/training");
      }}
    />
  );
}

type GameProps = Props & { stored: StoredOpponent; save: (next: StoredOpponent) => void; onDone: () => void };

/** The X01 scoring screen with me and the bot (m15-plan §3.4), then who it was (§3.5). */
function OpponentGame({ playerName, texts, game, onFind, stored, save, onDone }: GameProps) {
  const t = texts.randomPlayer;
  const { training, aborted } = stored;
  const [asking, setAsking] = useState(false);
  const match = matchOf(training);
  const view = projectMatch(match, { [ME]: playerName, [OPPONENT]: t.bot });
  const over = aborted || view.progress === "finished";
  const due = !over && opponentDue(training);
  const update = (next: OpponentTraining) => save({ training: next, aborted: false });
  const find = useAsyncAction(onFind, (result, filter) => {
    if (result.ok) update(newOpponentTraining(result.opponent, filter));
  });

  useMaximumSound(match);
  useWakeLock(!over);
  useEffect(() => {
    if (!due) return;
    const timer = setTimeout(() => save({ training: throwOpponent(training), aborted: false }), OPPONENT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [due, training, save]);

  const header = (
    <ScoreboardHeader
      title={headerTitle("x01", training.filter.rules, game)}
      status=" "
      sync="saved"
      hasError={false}
      onCancel={over ? null : () => setAsking(true)}
      home={over}
      texts={game}
    />
  );

  if (over) {
    return (
      <ScoreGrid
        header={header}
        body={
          <OpponentReveal
            training={training}
            aborted={aborted}
            texts={texts}
            pending={find.pending}
            error={find.error ? t.errors[find.error] : null}
            onNewOpponent={() => find.run(training.filter)}
            onDone={onDone}
            onUndo={!aborted && training.own.length > 0 ? () => update(undoDart(training)) : null}
          />
        }
      />
    );
  }

  const canChooseStarter = view.canChooseStarter;
  return (
    <>
      <StandardBoard
        board={view.board}
        texts={game}
        header={header}
        keypad={
          <Keypad
            texts={keypadTexts(game)}
            canThrow={!due}
            canUndo={!due && training.own.length > 0}
            onDart={(dart) => update(applyDart(training, dart))}
            onUndo={() => update(undoDart(training))}
          />
        }
        turnHint={due ? game.turnOf.replace("{name}", t.bot) : null}
        starterHint={canChooseStarter ? game.chooseStarter : null}
        onSelectStarter={canChooseStarter ? (id) => update(chooseStarter(training, id)) : undefined}
        onResign={null}
      />
      <ConfirmSheet
        open={asking}
        text={t.abortQuestion}
        confirmLabel={t.abortConfirm}
        cancelLabel={game.cancelBack}
        onConfirm={() => {
          setAsking(false);
          save({ training, aborted: true });
        }}
        onCancel={() => setAsking(false)}
      />
    </>
  );
}
