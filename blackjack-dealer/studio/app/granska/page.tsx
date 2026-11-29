// Granska (/granska/): the proofs. ?prov=<folder>&fil=<file> opens one proof, on a file when one is named.
import { Suspense } from "react";
import { GranskaView } from "@/components/review";
import { Page } from "@/components/shell";

export default function Granska() {
  return (
    <Suspense fallback={<Page title="Granska" />}>
      <GranskaView />
    </Suspense>
  );
}
