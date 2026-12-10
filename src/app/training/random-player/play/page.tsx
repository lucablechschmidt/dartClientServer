import type { Metadata } from "next";
import { Suspense } from "react";
import { OpponentScreen } from "@/components/screens/training/opponent-screen";
import { de } from "@/i18n/de";
import { requireSession } from "@/server/request";
import { findOpponentAction } from "@/server/training-actions";

export const metadata: Metadata = { title: de.training.randomPlayer.title };

async function Training() {
  const { session } = await requireSession();
  return (
    <OpponentScreen playerId={session.playerId} playerName={session.name} texts={de.training} game={de.game} onFind={findOpponentAction} />
  );
}

/** The scoring screen against a random player (M15). */
export default function RandomPlayerPlayPage() {
  return (
    <main>
      <Suspense fallback={<div className="score-grid" />}>
        <Training />
      </Suspense>
    </main>
  );
}
