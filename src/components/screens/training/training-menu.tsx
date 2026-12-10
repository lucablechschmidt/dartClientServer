import { SubPage } from "@/components/screens/account/sub-page";
import { CardLinkRow, CardList } from "@/components/ui/card-list";
import type { Texts } from "@/i18n/de";

/** M15: the training variants; another one is another row. */
export function TrainingMenu({ texts: t, back }: { texts: Texts["training"]; back: string }) {
  return (
    <SubPage title={t.title} back={back} backHref="/">
      <p className="text-sm text-fg-muted">{t.note}</p>
      <CardList label={t.title}>
        <CardLinkRow href="/training/checkouts" label={t.checkouts.title} subtitle={t.checkouts.subtitle} />
        <CardLinkRow href="/training/random-player" label={t.randomPlayer.title} subtitle={t.randomPlayer.subtitle} />
      </CardList>
    </SubPage>
  );
}
