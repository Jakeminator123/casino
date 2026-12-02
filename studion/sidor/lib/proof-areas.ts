// The proofs' areas (Jakob 2026-11-27: "kategoriseras och får organisation"): the field `area` of a proof.json, one of a
// few fixed words, by which Granska groups the proofs (components/proofs/ProofGrid.tsx). And what each proof
// stands at for him (standing, below), how much room it takes, and what tells two proofs with the same title apart. Data
// and pure functions, no DOM.
import type { Proof } from "./api.ts";

export const AREAS = [
  { id: "rorelser", word: "Rörelser" },
  { id: "ansikte-och-hander", word: "Ansikte och händer" },
  { id: "filmer", word: "Filmer" },
  { id: "bord-och-kamera", word: "Bord och kamera" },
  { id: "avatarer", word: "Avatarer" },
  { id: "studion", word: "Studion" },
] as const;
export type AreaId = (typeof AREAS)[number]["id"];
/** The word for a proof without an area, or with one that is not in the list. */
export const NO_AREA = "Utan område";

export const areaWord = (area: string | null | undefined): string => AREAS.find((a) => a.id === area)?.word ?? NO_AREA;

/** Group the already sorted proofs by area, preserving their order. */
export function byArea<T extends Pick<Proof, "area">>(proofs: readonly T[]): { word: string; proofs: T[] }[] {
  const groups = [...AREAS.map(({ word }) => word), NO_AREA];
  return groups
    .map((word) => ({ word, proofs: proofs.filter((p) => areaWord(p.area) === word) }))
    .filter((group) => group.proofs.length);
}

// ── The judge (the skill doma): its verdict in his place, never his ─────────
/** The judge's verdict word ("Bra", "Nja", "Inte bra"), or null where no judge has judged the proof. */
export const domOf = (p: Pick<Proof, "domare">): string | null => (typeof p.domare?.dom === "string" && p.domare.dom.trim() ? p.domare.dom.trim() : null);
/** The external voice's verdict word, or null. */
export const externOf = (p: Pick<Proof, "domare">): string | null => (typeof p.domare?.extern?.dom === "string" && p.domare.extern.dom.trim() ? p.domare.extern.dom.trim() : null);
/** The judge and the external voice disagree: marked, and first in its area. */
export const oense = (p: Pick<Proof, "domare">): boolean => p.domare?.oenig === true;
/** The tone of a verdict word, as the takes' chips have it. */
export const domTone = (dom: string | null): "ok" | "remark" | "bad" | "neutral" => (dom === "Bra" ? "ok" : dom === "Nja" ? "remark" : dom === "Inte bra" ? "bad" : "neutral");
/** A reason as a sentence (the external voice's carry where it is seen: "… (fil, ruta 30–42)" is left to the sentence alone). */
export const skalText = (s: string | { vad?: string } | null | undefined): string => (typeof s === "string" ? s : (s?.vad ?? "")).trim();

/**
 * Where a proof stands for him. "vantar": a card in Beslut asks him about it and has no answer. "domt": he has answered its
 * card or written a note on it. "utan": neither, and for him that too waits for his verdict (Jakob 2026-11-27: a proof
 * without his verdict is something that waits for him), only not asked in Beslut.
 */
export type Standing = "vantar" | "domt" | "utan";
export const STANDING_WORD: Record<Standing, string> = { vantar: "Väntar på dig i Beslut", domt: "Du har sagt ditt", utan: "Du har inte svarat" };

export function standing(id: string, cards: readonly { proof?: string; answer: unknown }[], notesOnIt: number): Standing {
  const own = cards.filter((c) => c.proof === id);
  if (own.some((c) => !c.answer)) return "vantar";
  if (own.some((c) => c.answer) || notesOnIt > 0) return "domt";
  return "utan";
}

/**
 * Whether he has said his word on a thing (a proof, or its originals that bear its name): the one answer that Prov, Start,
 * Biblioteket and the question before a removal read (standing over his notes, domen/anteckningar.json, and the cards,
 * domen/beslut.json). A verdict, a note or an answered card is his word; an unanswered card or nothing is not.
 */
export const hisWord = (id: string, cards: readonly { proof?: string; answer: unknown }[], notes: readonly { proof?: string }[]): Standing =>
  standing(id, cards, notes.filter((n) => n.proof === id).length);

type ReviewNote = {proof: string; file: string | null; choice: "bra" | "inte-bra" | null};
type ReviewProof = {id: string; takes?: readonly string[] | null; files: readonly {name: string}[]};
export type ReviewState = {waiting: boolean; label: string; next?: string; tone: "waiting" | "done" | "neutral"};

/** En anteckning om en äldre jämförelse får aldrig avgöra en ny film i samma prov. */
export function reviewState(proof: ReviewProof, cards: readonly {proof?: string; answer: unknown}[], notes: readonly ReviewNote[]): ReviewState {
  const own = notes.filter(n => n.proof === proof.id);
  const decision = standing(proof.id, cards, own.length);
  if (decision === "vantar") return {waiting: true, label: "Väntar i Beslut", tone: "waiting"};
  if (!proof.files.length) return {waiting: false, label: "Inga filer att visa", tone: "neutral"};
  if (!proof.takes) {
    if (decision === "utan") return {waiting: true, label: "Att bedöma", tone: "waiting"};
    const whole = own.find(n => n.file === null) ?? (proof.files.length === 1 ? own.find(n => n.file === proof.files[0].name) : undefined);
    if (whole?.choice === "bra") return {waiting: false, label: "Du har valt Bra", tone: "done"};
    if (whole?.choice === "inte-bra") return {waiting: false, label: "Behöver ändras", tone: "neutral"};
    return {waiting: false, label: "Återkoppling finns", tone: "neutral"};
  }
  const takes = proof.takes.filter(name => proof.files.some(f => f.name === name));
  if (!takes.length) return {waiting: false, label: "Jämförelseunderlag", tone: "neutral"};
  const replies = takes.map(name => own.find(n => n.file === name));
  const pending = takes.filter((_, i) => !replies[i]);
  if (pending.length) return {waiting: true, label: takes.length === 1 ? "Att bedöma" : `${pending.length} av ${takes.length} att bedöma`, next: pending[0], tone: "waiting"};
  if (replies.some(n => n?.choice === "inte-bra")) return {waiting: false, label: "Behöver ändras", tone: "neutral"};
  if (replies.every(n => n?.choice === "bra")) return {waiting: false, label: "Du har valt Bra", tone: "done"};
  return {waiting: false, label: "Du har lämnat återkoppling", tone: "neutral"};
}

/** How many of these proofs he has not said his word on: the count beside Granska in the menu and on the start page. */
export const withoutHisWord = (ids: readonly string[], cards: readonly { proof?: string; answer: unknown }[], notes: readonly { proof?: string }[]): number =>
  ids.filter((id) => hisWord(id, cards, notes) !== "domt").length;

/** The line over the proofs: how many, how many without his verdict, how many asked in Beslut, and their room. */
export function proofsLine(stands: readonly Standing[], bytes: number): string {
  const utan = stands.filter((s) => s === "utan").length, vantar = stands.filter((s) => s === "vantar").length;
  return [`${stands.length} prov`, `${utan} utan ditt svar`, ...(vantar ? [`${vantar} väntar på dig i Beslut`] : []), sizeWord(bytes)].join(" · ");
}

/**
 * The second line of a card whose title another proof shares ("Standarddockan" five times): the rest of its title after the
 * name, else the first sentence of its description, else its folder's name; null when the title is its own.
 */
export function telling(p: Pick<Proof, "id" | "description">, rest: string, shared: boolean): string | null {
  if (!shared) return null;
  if (rest) return rest;
  const first = (p.description ?? "").replace(/^[A-ZÅÄÖ ]{3,}:\s*/, "").split(/(?<=[.!?])\s/)[0]?.trim();
  return first ? (first.length > 110 ? `${first.slice(0, 108)}…` : first) : p.id;
}

/** The room a proof takes on the disk: its whole folder (the server's bytes, originals and text with it), else its films and pictures. */
export const proofBytes = (p: Pick<Proof, "files"> & { bytes?: number | null }): number => (typeof p.bytes === "number" ? p.bytes : p.files.reduce((s, f) => s + (f.bytes || 0), 0));

/**
 * Bytes in plain words, the one way the studio and the storage map (lagret/karta.ts) say a size: "84 kB", "412 MB",
 * "1,3 GB", counted in 1 024 as the computer's own folders do.
 */
export function sizeWord(bytes: number): string {
  if (!(bytes > 0)) return "0 kB";
  const kb = bytes / 1024, mb = kb / 1024;
  if (mb < 1) return `${Math.max(1, Math.round(kb))} kB`;
  return mb >= 1024 ? `${(mb / 1024).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} GB` : `${mb.toLocaleString("sv-SE", { maximumFractionDigits: mb < 10 ? 1 : 0 })} MB`;
}
