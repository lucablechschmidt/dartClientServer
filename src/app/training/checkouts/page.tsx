import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutScreen } from "@/components/screens/training/checkout-screen";
import { de } from "@/i18n/de";
import { requireSession } from "@/server/request";

export const metadata: Metadata = { title: de.training.checkouts.title };

async function Training() {
  const { session } = await requireSession();
  return <CheckoutScreen playerId={session.playerId} texts={de.training} game={de.game} />;
}

/** Checkout training (M15), without a setup. No tab bar, like the scoreboard. */
export default function CheckoutTrainingPage() {
  return (
    <main>
      <Suspense fallback={<div className="score-grid" />}>
        <Training />
      </Suspense>
    </main>
  );
}
