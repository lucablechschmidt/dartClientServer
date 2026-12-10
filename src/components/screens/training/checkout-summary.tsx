import { CardList, DetailRow } from "@/components/ui/card-list";
import { Button, PrimaryButton } from "@/components/ui/form-controls";
import type { CheckoutSummary } from "@/domain/training/checkouts";
import type { Texts } from "@/i18n/de";

type Props = { summary: CheckoutSummary; texts: Texts["training"]; onAgain: () => void; onDone: () => void };

/** The end of a checkout training: made of attempted, rate, highest finish, the missed ones. */
export function CheckoutSummaryView({ summary, texts, onAgain, onDone }: Props) {
  const t = texts.checkouts;
  const rate = summary.attempted > 0 ? `${Math.round((summary.made / summary.attempted) * 100)} %` : t.none;
  return (
    <div className="flex h-full flex-col px-4 pb-4">
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col justify-center gap-5">
        <h2 className="text-center text-fluid-xl font-bold tracking-tight">{t.summary}</h2>
        <CardList label={t.summary} tone="fill" className="min-h-0 overflow-y-auto">
          <DetailRow title={t.result} value={`${summary.made}/${summary.attempted}`} />
          <DetailRow title={t.rate} value={rate} />
          <DetailRow title={t.highest} value={summary.highest ?? t.none} />
          <DetailRow title={t.missed} detail={summary.missed.join(", ") || t.none} />
        </CardList>
        <div className="flex shrink-0 flex-col gap-2">
          <PrimaryButton type="button" onClick={onAgain}>
            {t.again}
          </PrimaryButton>
          <Button onClick={onDone}>{texts.done}</Button>
        </div>
      </div>
    </div>
  );
}
