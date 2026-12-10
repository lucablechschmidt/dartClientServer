import type { Metadata } from "next";
import { Suspense } from "react";
import { OpponentSetup } from "@/components/screens/training/opponent-setup";
import { Skeleton } from "@/components/ui/skeleton";
import { de } from "@/i18n/de";
import { requireSession } from "@/server/request";
import { findOpponentAction } from "@/server/training-actions";

export const metadata: Metadata = { title: de.training.randomPlayer.title };

async function Setup() {
  const { session } = await requireSession();
  return (
    <OpponentSetup playerId={session.playerId} texts={de.training} setupTexts={de.newGame} back={de.ui.back} onFind={findOpponentAction} />
  );
}

/** Setup of the training against a random player (M15). No tab bar, like the other setups. */
export default function RandomPlayerPage() {
  return (
    <main className="flex min-h-dvh flex-col bg-bg-grouped pt-safe">
      <Suspense fallback={<Skeleton label={de.ui.loading} />}>
        <Setup />
      </Suspense>
    </main>
  );
}
