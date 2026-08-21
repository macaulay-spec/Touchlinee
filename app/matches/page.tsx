import { Suspense } from "react";
import MatchesClient from "@/components/matches/MatchesClient";

export const dynamic = "force-dynamic";

export default function MatchesPage() {
  return (
    <Suspense fallback={null}>
      <MatchesClient />
    </Suspense>
  );
}
