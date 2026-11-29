// What a take's review in the older film bank says, as one of five verdicts with a sign, and whose word it is. No page of
// the studio reads it since 2026-11-29: it stands here for the server's tools that still do (tools/dealer-tree.ts,
// tools/produce.ts, tools/review-store.ts's test) and for lib/edge-stats.ts, lib/primaries.ts and lib/ledger.ts, and it
// goes with them and the bank. Pure: no DOM, no network; tests in studio/tests/bank-verdict.test.ts.
import type { Graph, MotionRecord, Take } from "../../src/clip-graph.ts";
import { formatDay } from "./names.ts";

export type Verdict = "primar" | "godkand" | "variant" | "vantar" | "underkand";
export const VERDICTS: readonly Verdict[] = ["primar", "godkand", "variant", "vantar", "underkand"];
export const VERDICT_LABEL: Record<Verdict, string> = { primar: "Primär", godkand: "Godkänd", variant: "Variant", vantar: "Väntar", underkand: "Underkänd" };
export const VERDICT_SIGN: Record<Verdict, string> = { primar: "★", godkand: "✓", variant: "◆", vantar: "○", underkand: "✕" };

/**
 * verdict: the chip. byJakob: the decision is Jakob's own (an acceptance with review.userAccepted, a rejection with his
 * words in review.userReview); false means a reviewer (an agent) decided and the chip says "av granskare". detail: a
 * word more where the five verdicts are too coarse ("sekundär", "renderas", "misslyckad"). provisional: the main agent and
 * a reviewer judged it for him, on his hand-over (review.provisional, tools/review-put.ts), in his words "dömd åt dig".
 * Never byJakob, not in his queue (awaitingJakob), and his own decision replaces it.
 */
export type VerdictInfo = { verdict: Verdict; byJakob: boolean; label: string; sign: string; detail: string | null; provisional: boolean };

export type Review = NonNullable<MotionRecord["review"]>;
type TakeLike = Pick<Take, "stage" | "decision" | "variant" | "explicitMain"> & { motion: Pick<MotionRecord, "review"> | null };

const info = (verdict: Verdict, byJakob: boolean, detail: string | null = null, provisional = false): VerdictInfo => ({
  verdict,
  byJakob,
  label: VERDICT_LABEL[verdict],
  sign: VERDICT_SIGN[verdict],
  detail,
  provisional,
});

/** Has Jakob said anything about this take? His words stand in review.userReview ("Jakob 2026-11-11: …"). */
export const jakobSaid = (review: Review | null | undefined): boolean => typeof review?.userReview === "string" && review.userReview.trim() !== "";

/** A provisional verdict (tools/review-store.ts applyProvisional): by whom, when, under which words of his, and why. */
export type Provisional = { by: string; at: string; mandate: string; note: string };
/**
 * A mandate in words: without the task's id the main agent stores in front of it (only an id in small letters with hyphens:
 * "dealer-37-20261120: pilot 02 till plats 4" reads "pilot 02 till plats 4") and without the mandate's id stored after it
 * ("…; mandatet dealer-b0-20261121"), with every date as day and month ("Jakob 2026-11-21: …" and "Jakob2026-11-18: …"
 * read "Jakob 21 nov: …" and "Jakob 18 nov: …"). His own words are otherwise kept whole.
 */
export const mandateText = (mandate: string): string =>
  mandate
    .replace(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+:\s*/, "")
    .replace(/\s*;\s*mandatet\s+\S+\s*$/, "")
    // a date, and a time with it, as day and month; read at noon, so that the day is the same in every time zone
    .replace(/(\p{L})?(?<!\d)(\d{4}-\d{2}-\d{2})(?:T[\d:.]+Z?)?(?!\d)/gu, (_, letter: string | undefined, day: string) => `${letter ? `${letter} ` : ""}${formatDay(`${day}T12:00`) ?? day}`);
/** The provisional verdict a take carries, or null; his own word always wins over one left behind. */
export function provisionalOf(review: Review | null | undefined): Provisional | null {
  const p = review?.provisional;
  if (!p || typeof p !== "object" || jakobSaid(review)) return null;
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  return { by: s(p.by), at: s(p.at), mandate: s(p.mandate), note: s(p.note) };
}

export function verdictOf(take: TakeLike): VerdictInfo {
  const review = take.motion?.review ?? null;
  if (take.stage !== "DONE") return info("vantar", false, take.stage === "FAILED" ? "misslyckad" : take.stage === "ORDERED" ? "renderas" : "inte klar");
  const provisional = !!provisionalOf(review);
  if (take.decision === "REJECTED") return info("underkand", jakobSaid(review), null, provisional);
  // A secondary alternative is played only when nothing better exists, and its words are about its faults.
  if (take.decision === "SECONDARY") return info("underkand", jakobSaid(review), "sekundär");
  const accepted = review?.userAccepted === true;
  if (take.explicitMain) return info("primar", accepted);
  if (take.variant) return info("variant", accepted, null, provisional);
  if (take.decision === "ACCEPTED") return info("godkand", accepted, null, provisional);
  return info("vantar", false);
}

// A verdict the main agent and a reviewer gave for him (provisional) reads "dömd åt dig": the verdict's own word and
// "åt dig". It does not wait for him (Jakob 2026-11-13: "Med andra ord vill jag inte se en sån här lista när jag är
// tillbaka!").
export const FOR_YOU = "åt dig";
const FOR_YOU_WORD: Partial<Record<Verdict, string>> = { godkand: "godkänd", variant: "variant", underkand: "underkänd" };
/** The verdict in words for a sentence: "godkänd", "variant"; judged for him: "godkänd åt dig", "underkänd åt dig". */
export function verdictPhrase(v: Pick<VerdictInfo, "verdict" | "provisional">): string {
  const word = v.provisional ? FOR_YOU_WORD[v.verdict] : null;
  return word ? `${word} ${FOR_YOU}` : VERDICT_LABEL[v.verdict].toLowerCase();
}
/** The chip of a verdict judged for him: the verdict's own label and the note "åt dig" (the chip is drawn dashed). */
export function provisionalChip(v: Pick<VerdictInfo, "verdict">): { label: string; note: string } {
  return { label: VERDICT_LABEL[v.verdict], note: FOR_YOU };
}
/**
 * Who judged it for him, when, under which words of his, and that his decision replaces it; the chip's tooltip and the
 * line above his buttons. "Godkänd åt dig av huvudagenten och en granskare, 13 nov, på ditt uppdrag: Jakob …. Inte
 * din egen dom; ditt beslut ersätter den." Without the block (only the verdict known) it names neither who nor his words.
 */
export function provisionalWords(v: Pick<VerdictInfo, "verdict">, p: Provisional | null = null): string {
  const said = verdictPhrase({ verdict: v.verdict, provisional: true });
  const head = [`${said[0].toUpperCase()}${said.slice(1)}${p?.by ? ` av ${p.by}` : ""}`, p?.at ? (formatDay(p.at) ?? "") : "", p?.mandate ? `på ditt uppdrag: ${mandateText(p.mandate)}` : ""];
  return `${head.filter(Boolean).join(", ")}. Inte din egen dom; ditt beslut ersätter den.`;
}

/**
 * The decision a take's buttons show as chosen, in the words of the review route; null when nothing is chosen. A
 * provisional verdict is not his choice, so none of his buttons shows as pressed for it.
 */
export function chosenDecision(take: TakeLike): "MAIN" | "ACCEPTED" | "VARIANT" | "REJECTED" | null {
  if (take.stage !== "DONE" || provisionalOf(take.motion?.review)) return null;
  if (take.decision === "REJECTED") return "REJECTED";
  if (take.explicitMain) return "MAIN";
  if (take.variant) return "VARIANT";
  return take.decision === "ACCEPTED" ? "ACCEPTED" : null;
}

// The words tools/review-store.ts writes when a decision comes without a note (SAID there). They are not Jakob's note,
// so a note field shows them as empty. studio/tests/verdict.test.ts checks this list against review-store itself.
export const SAID_WITHOUT_NOTE = [
  "vald som primär tagning i labbet.",
  "godkänd i labbet.",
  "godkänd som variant i labbet.",
  "sekundärt alternativ, satt i labbet.",
  "underkänd i labbet.",
  "återställd till ogranskad i labbet.",
];

/** Jakob's own note, without the name and date in front ("Jakob 2026-11-11: ") and without the store's default words. */
export function storedNote(review: Review | null | undefined): string {
  const text = String(review?.userReview ?? "")
    .replace(/^\S+ \d{4}-\d{2}-\d{2}: /, "")
    .trim();
  return SAID_WITHOUT_NOTE.includes(text) ? "" : text;
}

/** The day and name of Jakob's word, if any: "Jakob 2026-11-11". */
export function reviewStamp(review: Review | null | undefined): string | null {
  return /^(\S+ \d{4}-\d{2}-\d{2}):/.exec(String(review?.userReview ?? ""))?.[1] ?? null;
}

/**
 * Finished takes still waiting for Jakob's word, as the bank lists them: no userReview yet, not set aside by a reviewer
 * (rejected or secondary), and not judged for him (a provisional verdict does not wait for him; judgedForJakob lists
 * those).
 */
export function awaitingJakob(graph: Graph): Take[] {
  return Object.values(graph.takes)
    .filter((t) => t.stage === "DONE" && !jakobSaid(t.motion?.review) && t.decision !== "REJECTED" && t.decision !== "SECONDARY" && !provisionalOf(t.motion?.review))
    .sort((a, b) => a.order - b.order);
}

/** The takes judged for him (the chip's "åt dig", verdictOf provisional), in the order given: Granska's "Dömda åt dig". */
export function judgedForJakob(takes: readonly Take[]): Take[] {
  return takes.filter((t) => verdictOf(t).provisional);
}
