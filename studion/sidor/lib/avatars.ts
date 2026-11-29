// Avatarer (components/avatars): the persons, each with her three pictures, the measures taken out of them, whether her
// persondocka exists and how far a new dealer of her has come (GET /api/personer, studion/server/personer.ts). Something to look
// at: nothing here starts a step, paid or free. Data and pure functions, no DOM.
import { labUrl } from "./lab.ts";
import type { Measure, Person, Picture, Step } from "../../server/personer.ts";

export type { Measure, Person, Picture, Step };

export async function getPersons(): Promise<Person[]> {
  const response = await fetch(labUrl("/api/personer")).catch(() => null);
  const body = (await response?.json().catch(() => null)) as { persons?: Person[]; error?: string } | null;
  if (!response?.ok || !body?.persons) throw new Error(body?.error ?? "Personerna kunde inte läsas.");
  return body.persons;
}

/** A person's three pictures in the order they are shown, with the word for each. */
export const PICTURES: readonly { kind: Picture; word: string }[] = [
  { kind: "portratt", word: "Porträtt" },
  { kind: "helfigur", word: "Helfigur" },
  { kind: "halvfigur", word: "Halvfigur" },
];
export const pictureUrl = (person: string, kind: Picture) => labUrl(`/api/personer/bild?person=${encodeURIComponent(person)}&bild=${kind}`);

/** How a person's name reads in the studio: "amara-okonkwo" → "Amara Okonkwo". */
export const personName = (id: string) => id.split("-").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

/** The steps from pictures to prepared calls, in order, with the word for each. */
export const STEPS: readonly { step: Step; word: string }[] = [
  { step: "matt", word: "Mått" },
  { step: "ritning", word: "Ritning" },
  { step: "docka", word: "Docka" },
  { step: "system", word: "I editorn" },
  { step: "samling", word: "Rörelser" },
  { step: "giv", word: "Giv" },
  { step: "dockfilm", word: "Dockfilm" },
  { step: "rutor", word: "Rutor" },
  { step: "anrop", word: "Anrop" },
];
export const begun = (p: Person) => STEPS.some((s) => p.steps[s.step]);

/** How far a new dealer of the person has come, in one line: the last thing that exists. */
export function stateLine(p: Person): string {
  const s = p.steps;
  if (s.anrop && p.calls) return `Anropen är förberedda: ${p.calls.credits} krediter${p.calls.of ? `, ${p.calls.placed} av ${p.calls.of} hämtade` : ""}`;
  if (s.dockfilm) return "Dockfilmen är inspelad";
  if (s.samling) return p.motions ? `Dockan spelar ${p.motions} rörelser` : "Dockan har sin rörelsesamling";
  if (s.system) return "Dockan finns i editorn";
  if (s.docka) return "Dockan är byggd";
  if (s.matt) return "Mätt ur bilderna";
  return Object.keys(p.pictures).length ? "Bara bilderna än" : "Bilderna finns inte på den här datorn";
}

const MEASURE_WORD: readonly { key: Measure; word: string }[] = [
  { key: "langd", word: "Längd" },
  { key: "sw", word: "axlar" },
  { key: "ua", word: "överarm" },
  { key: "fa", word: "underarm" },
  { key: "ht", word: "bål" },
  { key: "huvud_h", word: "huvud" },
];
const cm = (meters: number) => (meters * 100).toLocaleString("sv-SE", { maximumFractionDigits: 1 });

/** The person's measures out of the pictures in one line, in centimetres; "" when she is not measured. */
export function measureLine(p: Person): string {
  const m = p.measures;
  if (!m) return "";
  const parts = MEASURE_WORD.filter(({ key }) => m[key] !== undefined)
    .map(({ key, word }) => `${word} ${cm(m[key]!)}${key === "huvud_h" && m.huvud_b !== undefined ? ` × ${cm(m.huvud_b)}` : ""}`);
  return parts.length ? `${parts.join(" · ").replace(/^./, (c) => c.toUpperCase())} cm` : "";
}
