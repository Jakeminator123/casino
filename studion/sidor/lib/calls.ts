// Beställ (/bestall/, components/calls/): the paid calls as the server reads them from the shared ledger (GET
// /api/anrop, filmen/betalda-anrop.ts) and the pure words and sums the page shows. The page only reads: nothing here places,
// approves or pays a call.
import type { PaidCall, PaidCalls, PaidDay, PaidKind, PaidState } from "../../../filmen/betalda-anrop.ts";
import { formatDay } from "./names.ts";

export type { PaidCall, PaidCalls, PaidDay, PaidKind, PaidState };

const ACCOUNT_WORD = { casino: 'Casino', scoutgaming: 'Scoutgaming', okant: 'Okänt konto' };
export const accountWord = (profile: PaidCall['profile']) => ACCOUNT_WORD[profile ?? 'casino'];

export const KIND_WORD: Record<PaidKind, string> = { bild: "Bild", film: "Film", modell: "3D-modell", annat: "Annat" };
export const STATE_WORD: Record<PaidState, string> = { lagd: "Väntar på att hämtas", hamtad: "Hämtad", misslyckad: "Föll", osaker: "Osäker" };
export const STATE_TONE: Record<PaidState, "brass" | "ok" | "bad" | "remark"> = { lagd: "brass", hamtad: "ok", misslyckad: "bad", osaker: "remark" };
/** Whose word a call went on, where the ledger holds it: his own yes. The agents' own calls say nothing more. */
export const ON_WORD: Partial<Record<PaidCall["on"], string>> = { jakob: "på ditt ja" };

/** Credits in Swedish: 6499 → "6 499". */
export const credits = (n: number): string => Math.round(n).toLocaleString("sv-SE");

/** A model as people read it: "kling_4" → "Kling 4". */
export const modelWord = (model: string): string => model.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());

/**
 * A word that names a file or a command, not a thing: a file name ("ut.mp4"), a path with two separators
 * ("personen/bilder/spanish-guy"; one, as in "Danilo/Frasse" or "och/eller", is a word) or a command's flag ("--steg").
 */
const filelike = (word: string): boolean => {
  const w = word.replace(/[,.;:!?]+$/, "");
  return /\.(?:ts|json|md|py|mp4|png|jpe?g|webp|glb)$/i.test(w) || (w.match(/[/\\]/g)?.length ?? 0) >= 2 || /^--\S/.test(w);
};
/**
 * What a call was for, in words (studion/AGENTS.md, "Vanlig svenska i studion"): a parenthesis that names a file, a path
 * or a command's flag goes, as does such a word on its own. "Spanishguy (personen/bilder/spanish-guy), dockan" →
 * "Spanishguy, dockan". A word at a time, so a long text costs no more than its length.
 */
export const plainWhat = (what: string): string =>
  what
    .replace(/\s*\(([^()]*)\)/g, (whole, inside: string) => (inside.split(/\s+/).some(filelike) ? "" : whole))
    .split(/(\s+)/)
    .filter((part) => !filelike(part))
    .join("")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());

/** A calendar day ("2026-11-27") in words: "27 nov". Read at noon, so that the day is the same in every time zone. */
export const dayWord = (day: string): string => formatDay(`${day}T12:00`) ?? day;

/** The time of day a call was placed: "23:30". */
export function timeWord(at: string): string {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
}

export type DayGroup = { day: string; calls: PaidCall[]; credits: number };
/** The calls by calendar day, in the order given (the server's: newest first). */
export function byDay(calls: readonly PaidCall[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const call of calls) {
    const last = groups.at(-1);
    if (last && last.day === call.day) { last.calls.push(call); last.credits += call.credits; }
    else groups.push({ day: call.day, calls: [call], credits: call.credits });
  }
  return groups;
}

/** How many calls are placed and wait to be collected. */
export const waitingCalls = (calls: readonly PaidCall[]): number => calls.filter((c) => c.state === "lagd").length;
/** What every call cost together. */
export const totalCredits = (calls: readonly PaidCall[]): number => calls.reduce((sum, c) => sum + c.credits, 0);
