import { Suspense } from "react";
import MatchCenterClient from "@/components/match/MatchCenterClient";

export const dynamic = "force-dynamic";

export default function MatchPage({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={null}>
      <MatchCenterClient id={params.id} />
    </Suspense>
  );
}
