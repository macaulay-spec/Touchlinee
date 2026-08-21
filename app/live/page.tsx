import { Suspense } from "react";
import LiveClient from "@/components/live/LiveClient";

export const dynamic = "force-dynamic";

export default function LivePage() {
  return (
    <Suspense fallback={null}>
      <LiveClient />
    </Suspense>
  );
}
