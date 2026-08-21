import { Suspense } from "react";
import HomeClient from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeClient />
    </Suspense>
  );
}
