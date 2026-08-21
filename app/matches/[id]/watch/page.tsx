import { Suspense } from "react";
import WatchClient from "@/components/watch/WatchClient";

export const dynamic = "force-dynamic";

export default function WatchPage({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={null}>
      <WatchClient id={params.id} />
    </Suspense>
  );
}
