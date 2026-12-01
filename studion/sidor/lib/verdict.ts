import type { Proof } from "./api.ts";

export type ProofVerdict = "ok" | "remarks" | "failed";
export const PROOF_VERDICT_LABEL: Record<ProofVerdict, string> = { ok: "Användbar", remarks: "Med anmärkningar", failed: "Underkänd" };

type ProofLike = Pick<Proof, "labels" | "verdicts"> & { takes?: readonly string[] | null };

/** A file's label as the proof gives it, else its name in words: "titta-runt.mp4" → "titta runt", "bild.JPG" → "bild" (every ending Granska shows, in any case). */
export const proofLabel = (proof: ProofLike, file: string): string => proof.labels?.[file] ?? file.replace(/\.(?:mp4|png|jpe?g)$/i, "").replaceAll("-", " ");

/** Display an explicit review of a take. Older proofs may carry "unreviewed" or just a descriptive label. */
export function proofVerdict(proof: ProofLike, file: string): ProofVerdict | null {
  if (Array.isArray(proof.takes) && !proof.takes.includes(file)) return null;
  const verdict = proof.verdicts?.[file];
  return verdict === "ok" || verdict === "remarks" || verdict === "failed" ? verdict : null;
}

/** A label is one short name and then everything known about the file: "Hemvy · salong (exakt, 4 s)" → name + rest. */
export function splitLabel(label: string): { name: string; rest: string } {
  const cut = label.search(/ \(|\. |: /);
  return cut >= 8 ? { name: label.slice(0, cut), rest: label.slice(cut).replace(/^[.:]\s*/, "").trim() } : { name: label, rest: "" };
}
