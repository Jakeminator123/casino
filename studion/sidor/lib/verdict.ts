// What a reviewer has said of a proof's files. A proof's files are takes (produced films or pictures that may be used:
// proof.json takes, a list of file names) or underlag (what was sent, a reference film, a measuring sheet, a look at a
// page). Only a take carries a review chip: the reviewer's verdict (proof.json verdicts[file] = ok | remarks | failed, or
// read from the words of its label), else "Väntar på granskaragenten", which is the reviewer's work, never Jakob's. A
// proof without a takes list counts as takes only the files a reviewer has judged; every other file carries no chip.
// His own word on a proof is lib/proof-notes.ts, the judge's in his place lib/proof-areas.ts. Pure: no DOM, no network.
import type { Proof } from "./api.ts";

export type ProofVerdict = "ok" | "remarks" | "failed" | "unreviewed";
export const PROOF_VERDICT_LABEL: Record<ProofVerdict, string> = { ok: "Användbar", remarks: "Med anmärkningar", failed: "Underkänd", unreviewed: "Väntar på granskaragenten" };

type ProofLike = Pick<Proof, "labels" | "verdicts"> & { takes?: readonly string[] | null };

/** A file's label as the proof gives it, else its name in words: "titta-runt.mp4" → "titta runt", "bild.JPG" → "bild" (every ending Granska shows, in any case). */
export const proofLabel = (proof: ProofLike, file: string): string => proof.labels?.[file] ?? file.replace(/\.(?:mp4|png|jpe?g)$/i, "").replaceAll("-", " ");

/** What the proof says of a file: its stated verdict, else the one its label's words give, else nothing. */
function statedVerdict(proof: ProofLike, file: string): ProofVerdict | null {
  const given = proof.verdicts?.[file];
  // A stated "unreviewed" is no verdict: where the label carries the reviewer's word, the word counts.
  if (given && given !== "unreviewed" && Object.hasOwn(PROOF_VERDICT_LABEL, given)) return given as ProofVerdict;
  return fromWords(proofLabel(proof, file).toLowerCase()) ?? (given === "unreviewed" ? "unreviewed" : null);
}

/** The verdict a label's words give. */
function fromWords(t: string): ProofVerdict | null {
  // A reviewer's word first in a parenthesis is a verdict too: "(faller, 1/5: …)", "(håller, 4/5: …)", "(möjlig variant, 3/5)".
  if (/inte användbar|underkän|not usable|\((?:faller|föll)[,:)]/.test(t)) return "failed";
  if (/användbar med|med anmärkning|som variant|\(möjlig variant[,:)]/.test(t)) return "remarks";
  if (/bara mätt|inte (?:rut)?granskad|inte rättad|ej granskad/.test(t)) return "unreviewed";
  if (/användbar|godkän|\(håller[,:)]/.test(t)) return "ok";
  return null;
}

/** Whether a file of the proof is a take: named in its takes list; without a list, judged by a reviewer. */
export function isProofTake(proof: ProofLike, file: string): boolean {
  if (Array.isArray(proof.takes)) return proof.takes.includes(file);
  const v = statedVerdict(proof, file);
  return v !== null && v !== "unreviewed";
}

/** A file's review chip: a take's verdict, "unreviewed" (Väntar på granskaragenten) for a take without one, null for underlag. */
export function proofVerdict(proof: ProofLike, file: string): ProofVerdict | null {
  return isProofTake(proof, file) ? (statedVerdict(proof, file) ?? "unreviewed") : null;
}

/** A label is one short name and then everything known about the file: "Hemvy · salong (exakt, 4 s)" → name + rest. */
export function splitLabel(label: string): { name: string; rest: string } {
  const cut = label.search(/ \(|\. |: /);
  return cut >= 8 ? { name: label.slice(0, cut), rest: label.slice(cut).replace(/^[.:]\s*/, "").trim() } : { name: label, rest: "" };
}
