"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RuleTile, ruleChoices, SCORE_CHOICES, ScoreChoice, SetupCard, StartBar, type Rule } from "@/components/screens/setup-shell";
import { isStoredOpponent, opponentKey } from "@/components/training/opponent-storage";
import { useStored } from "@/components/training/use-stored";
import { BackButton } from "@/components/ui/back-button";
import { CardLinkRow, CardList } from "@/components/ui/card-list";
import type { Choice } from "@/components/ui/choice-menu";
import { PageFrame } from "@/components/ui/page-frame";
import { useAsyncAction } from "@/components/ui/use-async-action";
import type { InvalidInput } from "@/domain/game";
import {
  legOf,
  ME,
  newOpponentTraining,
  OPPONENT,
  type FindOpponentResult,
  type OpponentFilter,
  type OpponentTraining,
} from "@/domain/training/opponent";
import { isLegFinished, scoreOf } from "@/domain/x01/selectors";
import type { Texts } from "@/i18n/de";

type Props = {
  playerId: string;
  texts: Texts["training"];
  setupTexts: Texts["newGame"];
  back: string;
  onFind: (filter: OpponentFilter) => Promise<FindOpponentResult | InvalidInput>;
};

/** The menu's value for "no limit". */
const ANY = 0;
const AVERAGES = [40, 50, 60, 80];
const AVERAGE_RANGE = { min: 20, max: 180 };

/** The row back into a training that is not over yet. */
function Resume({ training, texts: t }: { training: OpponentTraining; texts: Texts["training"]["randomPlayer"] }) {
  const leg = legOf(training);
  if (isLegFinished(leg)) return null;
  const facts = t.resumeFacts
    .replace("{start}", String(leg.rules.startScore))
    .replace("{rest}", String(scoreOf(leg, ME)))
    .replace("{bot}", String(scoreOf(leg, OPPONENT)));
  return (
    <CardList label={t.resume}>
      <CardLinkRow href="/training/random-player/play" label={t.resume} subtitle={facts} />
    </CardList>
  );
}

/**
 * Setup of "Random Player" (m15-plan §3.3): start score and rules like in X01, and the opponent's maximum average.
 * A running training can be taken up again; starting a new one replaces it.
 */
export function OpponentSetup({ playerId, texts, setupTexts, back, onFind }: Props) {
  const t = texts.randomPlayer;
  const router = useRouter();
  const [stored, save] = useStored(opponentKey(playerId), isStoredOpponent);
  /** What was stored when "start" was tapped: the new training must not show up here before the screen changes. */
  const [before, setBefore] = useState(stored);
  const [startScore, setStartScore] = useState(501);
  const [inRule, setInRule] = useState<Rule>("single");
  const [outRule, setOutRule] = useState<Rule>("double");
  const [maxAverage, setMaxAverage] = useState(ANY);
  const filter: OpponentFilter = { rules: { startScore, inRule, outRule }, maxAverage: maxAverage === ANY ? null : maxAverage };
  /** The choices the last search failed for: the error goes away once they change. */
  const [failed, setFailed] = useState<string | null>(null);
  const find = useAsyncAction(onFind, (result, searched) => {
    if (!result.ok) {
      setFailed(JSON.stringify(searched));
      return;
    }
    save({ training: newOpponentTraining(result.opponent, searched), aborted: false });
    router.push("/training/random-player/play");
  });
  const averages: Choice<number>[] = [...AVERAGES.map((value) => ({ value, label: String(value) })), { value: ANY, label: t.anyAverage }];
  const averageText = maxAverage === ANY ? t.summaryAny : t.summaryAverage.replace("{n}", String(maxAverage));
  const shown = find.pending ? before : stored;

  return (
    <div className="flex flex-1 flex-col bg-bg-grouped px-4 text-fg">
      <PageFrame className="flex-1 gap-4 pb-4">
        <div className="flex">
          <BackButton href="/training" label={back} />
        </div>
        <div>
          <h1 className="text-title font-bold tracking-tight">{t.title}</h1>
          <p className="text-sm text-fg-muted">{texts.title}</p>
        </div>
        {shown && !shown.aborted && <Resume training={shown.training} texts={t} />}
        <SetupCard>
          <ScoreChoice
            title={setupTexts.startScore}
            subtitle={setupTexts.cardSubtitles.x01}
            value={startScore}
            options={SCORE_CHOICES}
            onChange={setStartScore}
            customLabel={setupTexts.customScore}
          />
          <div className="grid grid-cols-2 gap-3">
            <RuleTile
              name="inRule"
              label={setupTexts.inRule}
              value={inRule}
              onChange={setInRule}
              options={ruleChoices(setupTexts.inNames)}
            />
            <RuleTile
              name="outRule"
              label={setupTexts.outRule}
              value={outRule}
              onChange={setOutRule}
              options={ruleChoices(setupTexts.outNames)}
            />
          </div>
        </SetupCard>
        <SetupCard>
          <ScoreChoice
            name="maxAverage"
            title={t.maxAverage}
            subtitle={t.maxAverageSubtitle}
            value={maxAverage}
            options={averages}
            onChange={setMaxAverage}
            customLabel={t.customAverage}
            range={AVERAGE_RANGE}
          />
        </SetupCard>
      </PageFrame>
      <StartBar
        label={t.start}
        summary={[startScore, averageText].join(" · ")}
        error={find.error && failed === JSON.stringify(filter) ? t.errors[find.error] : null}
        type="button"
        disabled={find.pending}
        aria-busy={find.pending || undefined}
        onClick={() => {
          setBefore(stored);
          find.run(filter);
        }}
      />
    </div>
  );
}
