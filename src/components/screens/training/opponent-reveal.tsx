import { Button, FormError, PrimaryButton } from "@/components/ui/form-controls";
import { x01Stats } from "@/domain/stats/x01";
import { legOf, ME, type OpponentTraining } from "@/domain/training/opponent";
import { winnerOf } from "@/domain/game";
import type { Texts } from "@/i18n/de";

type Props = {
  training: OpponentTraining;
  aborted: boolean;
  texts: Texts["training"];
  pending: boolean;
  error: string | null;
  onNewOpponent: () => void;
  onDone: () => void;
  /** Takes back my last dart; null after giving up. */
  onUndo: (() => void) | null;
};

const average = (n: number) => n.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** The end (m15-plan §3.5): won or lost, and only now who the opponent was. */
export function OpponentReveal({ training, aborted, texts, pending, error, onNewOpponent, onDone, onUndo }: Props) {
  const t = texts.randomPlayer;
  const leg = legOf(training);
  const { opponent } = training;
  const ownDarts = training.own.reduce((n, v) => n + v.darts.length, 0);
  const title = aborted ? t.aborted : winnerOf(leg) === ME ? t.won : t.lost;
  const facts = t.opponentFacts
    .replace("{date}", new Date(opponent.playedAt).toLocaleDateString("de-DE"))
    .replace("{average}", average(opponent.average))
    .replace("{darts}", String(opponent.darts));
  const own = t.ownFacts.replace("{average}", average(x01Stats([leg], ME).average)).replace("{darts}", String(ownDarts));

  return (
    <div className="flex h-full flex-col px-4 pb-4">
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col justify-center gap-5 text-center motion-safe:animate-rise-in">
        <h1 className="text-fluid-xl font-bold tracking-tight">{title}</h1>
        <div className="flex flex-col gap-1">
          <p className="text-sm text-fg-muted">{t.opponentWas}</p>
          <p className="text-fluid-xl font-bold wrap-anywhere">{opponent.name}</p>
          <p className="text-sm text-fg-muted tabular-nums">{facts}</p>
        </div>
        <p className="tabular-nums">{own}</p>
        <div className="flex flex-col gap-2">
          {error && <FormError centered>{error}</FormError>}
          <PrimaryButton type="button" onClick={onNewOpponent} pending={pending}>
            {t.newOpponent}
          </PrimaryButton>
          <Button onClick={onDone}>{texts.done}</Button>
          {onUndo && (
            <Button variant="quiet" onClick={onUndo} disabled={pending}>
              {t.undoLast}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
