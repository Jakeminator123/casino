// Karta, Klippen (?vy=klipp; components/schemat/Klippval.tsx): en persons klipp per sekvens ur filmregistret, och hans val
// av förval, varianter och det som är bort. Formerna är svaren från GET /api/filmregister och GET och POST
// /api/filmregister/<person>/<kamera> (studion/server/film-routes.ts). Här står det sidan räknar: ordningen (sekvenserna
// med något att välja mellan först), hur en sekvens skrivs (stadiet och ankarena som Kartas andra vyer skriver en rörelse),
// vad som skiljer två sekvenser med samma skrivning (bordet före, kort), vad en rad säger om ett klipp (vad som skiljer två
// tagningar av samma sekvens: rörelsen, annars filmen de är skurna ur; och varför ett klipp inte har någon film), och
// läsningen och sparandet. Raden med de tre valen är lib/valrad.ts. Ren kod utom läsningen och sparandet, ingen DOM.
import type { Filmregistret, KlippRad, RegistretIListan, SekvensRad, Valt } from "../../server/film-routes.ts";
import { flik } from "./bibliotek.ts";
import { KALLOR } from "./kallsegment.ts";
import { labUrl } from "./lab.ts";
import { kortplatsOrd } from "./schemat.ts";
import { personName } from "./avatars.ts";
import type { Val } from "./valrad.ts";

export type { Filmregistret, KlippRad, RegistretIListan, SekvensRad, Valt };

// ── Ordningen ───────────────────────────────────────────────────────────────
/** Sekvensens klipp i en fast ordning (registrets namn på klippen), så att en rad inte flyttar sig när han väljer. */
export const klippen = (s: SekvensRad): KlippRad[] =>
  [...(s.forval ? [s.forval] : []), ...s.varianter, ...s.oklassade, ...s.bort].sort((a, b) => a.id.localeCompare(b.id, "sv", { numeric: true }));

/** Sekvenserna med något att välja mellan (fler än ett klipp) först, sedan de med ett enda; registrets ordning inom båda. */
export function ordnaSekvenser(sekvenser: readonly SekvensRad[]): { attValja: SekvensRad[]; ettKlipp: SekvensRad[] } {
  return { attValja: sekvenser.filter((s) => klippen(s).length > 1), ettKlipp: sekvenser.filter((s) => klippen(s).length <= 1) };
}

/** Registret efter ett val: sekvensen i svaret ersätter den med samma nyckel, på samma plats. */
export const medSekvens = (sekvenser: readonly SekvensRad[], ny: SekvensRad): SekvensRad[] => sekvenser.map((s) => (s.sekvens === ny.sekvens ? ny : s));

// ── Hur en sekvens skrivs ───────────────────────────────────────────────────
/** En skrivning i hans ord: stadiets namn (eller dess id när schemat inte är läst), platsen och riktningen, och ankarena med pilar. */
export type SekvensNamn = { stadium: string; plats: string | null; ankare: string };
/**
 * GIV A2M>A3P4C1 som Kartas andra vyer skriver en rörelse: {stadium: "Ett kort ut", ankare: "A2M → A3P4C1"};
 * SPELARENS TUR P4 A1V>A1V får plats: "plats 4", AVSLUT P4 ut A1>A1 "plats 4, ut". stadier: schemats stadier (id och namn).
 */
export function sekvensNamn(skrivs: string, stadier: readonly { id: string; namn: string }[] = []): SekvensNamn {
  const m = /^(.+?) (?:P([1-7]) )?(?:(ut|in) )?([^ >]+(?:>[^ >]+)+)$/.exec(skrivs);
  if (!m) return { stadium: skrivs, plats: null, ankare: "" };
  const plats = [m[2] ? `plats ${m[2]}` : null, m[3] ?? null].filter(Boolean).join(", ") || null;
  return { stadium: stadier.find((s) => s.id === m[1])?.namn ?? m[1], plats, ankare: m[4].split(">").join(" → ") };
}

// ── Bordet före ─────────────────────────────────────────────────────────────
/** Bordet vid sekvensens första ruta, läst ur dess nyckel (lagret/filmregister.ts sekvensAv); null när korten är ett lager. */
export type BordFore = { filten: string[]; hand: number; slask: number; rygg: string[]; marker: string | null };
export function bordetFore(s: Pick<SekvensRad, "sekvens" | "skrivs">): BordFore | null {
  if (!s.sekvens.startsWith(`${s.skrivs} | `)) return null;
  const [filten = "", ...resten] = s.sekvens.slice(s.skrivs.length + 3).split(" | ");
  const del = (ord: string) => resten.find((r) => r.startsWith(`${ord} `))?.slice(ord.length + 1) ?? null;
  const lista = (t: string | null) => (t ?? "").split(" ").filter(Boolean);
  return { filten: lista(filten), hand: Number(del("hand") ?? 0), slask: Number(del("slask") ?? 0), rygg: lista(del("rygg")), marker: del("marker") };
}

const MATT: { ord: (b: BordFore) => string }[] = [
  { ord: (b) => (b.filten.length ? `${b.filten.length} kort på filten` : "inga kort på filten") },
  { ord: (b) => `${b.hand} i handen` },
  { ord: (b) => `${b.slask} i slasken` },
  { ord: (b) => `${b.rygg.length} med ryggen upp` },
  { ord: (b) => (b.marker ? `marker vid ${/^P[1-7]$/.test(b.marker) ? `plats ${b.marker.slice(1)}` : b.marker}` : "inga marker") },
];
/** Högst så många kort nämns vid namn när bara korten skiljer. */
const KORT_VID_NAMN = 3;

/**
 * Det som skiljer sekvenser med samma skrivning åt, kort, per sekvensens nyckel: de få mått på bordet före som behövs för att
 * skilja dem ("6 kort på filten", "16 i slasken"); är några ändå lika, korten på filten som de andra inte har ("med plats 4,
 * kort 3"). En sekvens vars skrivning är ensam, eller vars kort är ett lager, får inget.
 */
export function bordetsSkillnad(sekvenser: readonly Pick<SekvensRad, "sekvens" | "skrivs">[]): Map<string, string> {
  const ut = new Map<string, string>();
  const perSkrivs = new Map<string, { sekvens: string; bord: BordFore }[]>();
  for (const s of sekvenser) {
    const bord = bordetFore(s);
    if (bord) perSkrivs.set(s.skrivs, [...(perSkrivs.get(s.skrivs) ?? []), { sekvens: s.sekvens, bord }]);
  }
  for (const grupp of perSkrivs.values()) {
    if (grupp.length < 2) continue;
    // Ett mått i taget, i MATTs ordning, och bara det som skiljer fler åt än de redan valda: helst bara antalet på filten.
    const olika: typeof MATT = [];
    const antal = (matt: typeof MATT) => new Set(grupp.map((g) => matt.map((m) => m.ord(g.bord)).join(", "))).size;
    for (const m of MATT) if (antal(olika) < grupp.length && antal([...olika, m]) > antal(olika)) olika.push(m);
    const matt = new Map(grupp.map((g) => [g.sekvens, olika.map((m) => m.ord(g.bord)).join(", ")]));
    for (const g of grupp) {
      const lika = grupp.filter((h) => matt.get(h.sekvens) === matt.get(g.sekvens));
      let text = matt.get(g.sekvens) ?? "";
      if (lika.length > 1) {
        // Korten de lika har gemensamt säger inget; de som är kvar skiljer just den här från de andra.
        const gemensamma = lika.map((h) => new Set(h.bord.filten)).reduce((a, b) => new Set([...a].filter((k) => b.has(k))));
        const egna = g.bord.filten.filter((k) => !gemensamma.has(k));
        const kort = egna.slice(0, KORT_VID_NAMN).map(kortplatsOrd).join(" och ") + (egna.length > KORT_VID_NAMN ? " …" : "");
        if (egna.length) text = [text, `med ${kort}`].filter(Boolean).join(", ");
      }
      if (text) ut.set(g.sekvens, text);
    }
  }
  return ut;
}

// ── Ett klipp som en rad ────────────────────────────────────────────────────
const sekunder = (s: number) => `${s.toLocaleString("sv-SE", { maximumFractionDigits: 1 })} s`;
/** Klippets längd: "1,3 s"; null utan rutor eller bildtakt. */
const klippetsLangd = (k: Pick<KlippRad, "antal" | "fps">) => (k.antal && k.fps ? sekunder(k.antal / k.fps) : null);
/** Det raden säger om klippet under namnet: källan när den finns, och längden i sekunder. */
export function klippetsOm(k: Pick<KlippRad, "kalla" | "antal" | "fps">): string {
  return [k.kalla ? KALLOR[k.kalla] : null, klippetsLangd(k)].filter(Boolean).join(" · ");
}
/** Filmen raden spelar: den skurna filen, annars det rena snittet; null när ingen fil ligger där. */
export const klippetsFilm = (k: Pick<KlippRad, "skuren" | "snitt">): string | null => k.skuren ?? k.snitt;
/** Det rutan säger när ingen film ligger där: väntar klippet på sitt efterarbete, eller är det bara inte skuret. */
export const utanFilm = (k: Pick<KlippRad, "saknas">): string => (k.saknas === "efterarbete" ? "Väntar på efterarbetet" : "Inte skuret än");

/** Filmen klippet är skuret ur och var i den: "ur rundan med 56 kort, del 2, 12,4 s in" ("från början" vid första rutan); null när originalet inte har något namn. */
export function urFilmen(k: Pick<KlippRad, "ur" | "rutor" | "fps">): string | null {
  if (!k.ur) return null;
  const vid = k.rutor && k.fps ? (k.rutor[0] === 0 ? "från början" : `${sekunder(k.rutor[0] / k.fps)} in`) : null;
  return [`ur ${k.ur}`, vid].filter(Boolean).join(", ");
}
const stor = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/**
 * En tagning i sin sekvens, som raden visar den: det som skiljer den från sekvensens andra tagningar är namnet, resten står
 * mindre under. Är alla samma rörelse är namnet filmen den är skuren ur och var i den ("Ur rundan med 16 kort, del 3, från
 * början") och rörelsen står under; annars är namnet rörelsen ("Till skon: Danilo") och filmen står under. Längden sist.
 */
export function tagningen(k: KlippRad, sekvensensKlipp: readonly Pick<KlippRad, "rorelse">[]): { namn: string; om: string } {
  const film = urFilmen(k), rorelse = k.rorelsensNamn;
  const sammaRorelse = new Set(sekvensensKlipp.map((x) => x.rorelse)).size <= 1;
  const [namn, under] = sammaRorelse && film ? [stor(film), rorelse] : [rorelse ?? (film ? stor(film) : "Okänd rörelse"), rorelse ? film : null];
  return { namn, om: [under, klippetsLangd(k)].filter(Boolean).join(" · ") };
}

/** Ett register i hans ord: "Viktor Berg, kamera 4". */
export const registretsNamn = (r: { person: string; kamera: string }) => `${personName(r.person)}, ${/^plats(\d)$/.test(r.kamera) ? `kamera ${r.kamera.slice(5)}` : r.kamera}`;

// ── Läsningen och sparandet ─────────────────────────────────────────────────
const vag = (person: string, kamera: string) => labUrl(`/api/filmregister/${encodeURIComponent(person)}/${encodeURIComponent(kamera)}`);
async function svaret<T>(svar: Response | null, vad: string): Promise<T> {
  if (!svar) throw new Error("Servern svarar inte.");
  const body = (await svar.json().catch(() => null)) as (T & { error?: unknown }) | null;
  if (!svar.ok || !body) throw new Error(typeof body?.error === "string" ? body.error : `${vad} (svar ${svar.status}).`);
  return body;
}
export const lasRegistren = (signal?: AbortSignal) =>
  fetch(labUrl("/api/filmregister"), { signal }).catch(() => null).then((r) => svaret<{ registren: RegistretIListan[] }>(r, "Registren kunde inte läsas")).then((b) => b.registren);
export const lasRegistret = (person: string, kamera: string, signal?: AbortSignal) =>
  fetch(vag(person, kamera), { signal }).catch(() => null).then((r) => svaret<Filmregistret>(r, "Registret kunde inte läsas"));
/**
 * Hans val för ett klipp, med flikens id: servern sparar det bara från en flik den själv håller öppen, och vägrar en agents
 * sida med ord. Svaret är klippets sekvens efter ändringen; ett nej kastas med serverns ord. hamta: för provet.
 */
export const sparaKlippval = (person: string, kamera: string, id: string, val: Val | null, hamta: typeof fetch = fetch) =>
  hamta(vag(person, kamera), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, val, flik: flik() }) })
    .catch(() => null)
    .then((r) => svaret<Valt>(r, "Valet sparades inte"));
