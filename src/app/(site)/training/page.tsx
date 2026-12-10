import type { Metadata } from "next";
import { Suspense } from "react";
import { TrainingMenu } from "@/components/screens/training/training-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { de } from "@/i18n/de";
import { requireSession } from "@/server/request";

export const metadata: Metadata = { title: de.training.title };

async function Menu() {
  await requireSession();
  return <TrainingMenu texts={de.training} back={de.ui.back} />;
}

/** Training (M15): choose a variant. */
export default function TrainingPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<Skeleton label={de.ui.loading} />}>
        <Menu />
      </Suspense>
    </main>
  );
}
