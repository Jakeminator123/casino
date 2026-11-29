"use client";

// Granska (/granska/): one page, two parts chosen in its header (GranskaFrame). Filmer (ReviewView): the takes that wait
// for Jakob's word, those judged for him and every take; Prov (ProofsView): the proof folders under assets/proofs/. The
// address says which (lib/review.ts partOf: ?vy=prov or ?prov=<folder> is Prov).
// Must be inside <Suspense> (useSearchParams).
import { useSearchParams } from "next/navigation";
import { partOf } from "../../lib/review.ts";
import { ProofsView } from "../proofs/ProofsView";
import { ReviewView } from "./ReviewView";

export function GranskaView() {
  const part = partOf(useSearchParams());
  return part === "prov" ? <ProofsView /> : <ReviewView />;
}
