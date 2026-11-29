"use client";

// Granska (/granska/): the proofs under assets/proofs/ (components/proofs/ProofsView), as cards or, with ?prov=<folder>,
// one of them open. Must be inside <Suspense> (ProofsView reads the address).
import { ProofsView } from "../proofs/ProofsView";

export function GranskaView() {
  return <ProofsView />;
}
