import { Suspense } from "react";
import Explorer from "@/components/Explorer";

export default function Home() {
  return (
    <Suspense fallback={<div className="p-8 text-zinc-500">Loading…</div>}>
      <Explorer />
    </Suspense>
  );
}
