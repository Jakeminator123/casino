// Karta, Klippen (?vy=klipp; components/schemat/Klippval.tsx): en persons klipp per sekvens ur filmregistret, och hans val
// av förval, varianter och det som är bort. Formerna är svaren från GET /api/filmregister och GET och POST
// /api/filmregister/<person>/<kamera> (studion/server/film-routes.ts). Här står det sidan räknar: ordningen (överst bara
// sekvenserna där det automatiska förvalet är osäkert, sedan de avgjorda, sist de med ett klipp), vilket klipp som spelas och
// vems förvalet är, hur en sekvens skrivs (stadiet och ankarena som Kartas andra vyer skriver en rörelse),
// vad som skiljer två sekvenser med samma skrivning (källan vid handbytet, det filmen själv visar, bordet före där korten är
// kvar i filmen, och filmens klass när registret har flera), vad en rad säger om ett klipp (vad som skiljer två
// tagningar av samma sekvens: rörelsen, annars filmen de är skurna ur; och varför ett klipp inte har någon film), och
// läsningen och sparandet. Raden med de tre valen är lib/valrad.ts. Ren kod utom läsningen och sparandet, ingen DOM.
import type { Filmregistret, KlippRad, RegistretIListan, SekvensRad, Valt } from "../../server/film-routes.ts";
import { flik } from "./bibliotek.ts";
import { KALLOR } from "./kallsegment.ts";
import { labUrl } from "./lab.ts";
import { kortplatsOrd } from "./schemat.ts";
import { personName } from "./avatars.ts";
import type { Forvalet, Val } from "./valrad.ts";

export type { Filmregistret, KlippRad, RegistretIListan, SekvensRad, Valt };

// ── Ordningen ───────────────────────────────────────────────────────────────
/** Sekvensens klipp i en fast ordning (registrets namn på klippen), så att en rad inte flyttar sig när han väljer. */
export const klippen = (s: SekvensRad): KlippRad[] =>
  [...(s.forval ? [s.forval] : []), ...s.varianter, ...s.oklassade, ...s.bort].sort((a, b) => a.id.localeCompare(b.id, "sv", { numeric: true }));

/**
 * Sekvenserna i tre delar, registrets ordning inom var och en: de där det automatiska förvalet är osäkert (två tagningar lika
 * bra efter reglerna, så att valet egentligen är hans), de andra med fler än ett klipp (avgjorda: hans förval, eller ett
 * automatiskt som reglerna säkert ger), och de med ett enda. osakra: sekvensernas nycklar som var osäkra när registret lästes,
 * så att en sekvens inte flyttar sig under musen när han väljer i den; utan dem gäller sekvensens eget osakert.
 */
export function ordnaSekvenser(sekvenser: readonly SekvensRad[], osakra?: ReadonlySet<string>): { osakra: SekvensRad[]; avgjorda: SekvensRad[]; ettKlipp: SekvensRad[] } {
  const osaker = (s: SekvensRad) => (osakra ? osakra.has(s.sekvens) : s.osakert === true);
  const flera = sekvenser.filter((s) => klippen(s).length > 1);
  return { osakra: flera.filter(osaker), avgjorda: flera.filter((s) => !osaker(s)), ettKlipp: sekvenser.filter((s) => !flera.includes(s)) };
}
/** Sekvensernas nycklar där det automatiska förvalet är osäkert, som registret lästes. */
export const osakraSekvenser = (sekvenser: readonly Pick<SekvensRad, "sekvens" | "osakert">[]): Set<string> => new Set(sekvenser.filter((s) => s.osakert).map((s) => s.sekvens));

/** Om klippet är det som spelas i sin sekvens, och då vems förvalet är: hans eget, eller valt av reglerna; annars null. */
export const forvaletAv = (s: Pick<SekvensRad, "spelas" | "automatiskt">, k: Pick<KlippRad, "id">): Forvalet | null =>
  s.spelas && s.spelas === k.id ? (s.automatiskt ? "automatiskt" : "ditt") : null;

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
/**
 * Bordet vid sekvensens första ruta, där det hör till sekvensen: de liggande korten är kvar i filmen (insamlingen). null när
 * korten är ett lager eller tas bort ur filmen av efterarbetet; då är alla tagningar av rörelsen samma sekvens
 * (lagret/filmregister.ts sekvensAv, egetAv).
 */
export type BordFore = { filten: string[]; hand: number; slask: number; rygg: string[]; marker: string | null };
export function bordetFore(s: Pick<SekvensRad, "eget">): BordFore | null {
  const b = s.eget?.fore;
  return b ? { filten: [...b.paFilten].sort(), hand: b.iHanden, slask: b.iSlasken, rygg: [...(b.kortMedRyggUpp ?? [])].sort(), marker: b.treMarker ?? null } : null;
}
/** Det filmen själv visar utöver skrivningen, där de liggande korten är borta: kort klippet lägger, och korten i slasken. */
export function sekvensensEget(s: Pick<SekvensRad, "eget">): string | null {
  const e = s.eget;
  if (!e || e.fore) return null;
  return [e.lagger.length ? `lägger ${e.lagger.map(kortplatsOrd).join(" och ")}` : null, e.slask ? `${e.slask} i slasken` : null].filter(Boolean).join(", ") || null;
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
 * kort 3"). En sekvens vars skrivning är ensam, eller vars kort är ett lager, får inget. Där de liggande korten är borta ur
 * filmen står i stället det klippet själv visar (sekvensensEget: "lägger dealerns kort 3", "16 i slasken").
 */
export function bordetsSkillnad(sekvenser: readonly Pick<SekvensRad, "sekvens" | "skrivs" | "eget">[]): Map<string, string> {
  const ut = new Map<string, string>();
  const perSkrivs = new Map<string, { sekvens: string; bord: BordFore }[]>();
  for (const s of sekvenser) {
    const bord = bordetFore(s), eget = sekvensensEget(s);
    if (bord) perSkrivs.set(s.skrivs, [...(perSkrivs.get(s.skrivs) ?? []), { sekvens: s.sekvens, bord }]);
    else if (eget) ut.set(s.sekvens, eget);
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
/**
 * Filmen raden spelar: klippet utan de liggande korten när det finns (så spelas det, med korten som ett lager, och så går
 * två tagningar från olika bord att jämföra), annars den skurna filen, annars det rena snittet; null när ingen fil ligger där.
 */
export const klippetsFilm = (k: Pick<KlippRad, "skuren" | "snitt" | "utanKort">): string | null => k.utanKort ?? k.skuren ?? k.snitt;
/**
 * Filmens klass per sekvensens nyckel ("klingO3_4k · 2160p · ankarbilder"), bara när registret har fler än en: klipp av olika
 * klass är aldrig varianter av varandra (Jakob 2026-12-03), och med en enda klass säger den inget.
 */
export function klassernasSkillnad(sekvenser: readonly Pick<SekvensRad, "sekvens" | "klass">[]): Map<string, string> {
  if (new Set(sekvenser.map((s) => s.klass ?? "")).size < 2) return new Map();
  return new Map(sekvenser.map((s) => [s.sekvens, s.klass ?? "okänd film"]));
}
/**
 * Källan per sekvensens nyckel ("Danilo"), bara där en annan sekvens med samma skrivning och klass har en annan: vid handbytet
 * och dealerns första kort är Danilos väg och Frasses två sekvenser, och utan källan hette de lika.
 */
export function kallornasSkillnad(sekvenser: readonly Pick<SekvensRad, "sekvens" | "skrivs" | "klass" | "kalla">[]): Map<string, string> {
  const per = new Map<string, Set<string>>();
  for (const s of sekvenser) if (s.kalla) per.set(`${s.skrivs}\n${s.klass ?? ""}`, (per.get(`${s.skrivs}\n${s.klass ?? ""}`) ?? new Set()).add(s.kalla));
  return new Map(sekvenser.filter((s) => s.kalla && (per.get(`${s.skrivs}\n${s.klass ?? ""}`)?.size ?? 0) > 1).map((s) => [s.sekvens, KALLOR[s.kalla!]]));
}
/** Raden bredvid en sekvens namn, per nyckel: det som skiljer den från de andra med samma skrivning (bordetsSkillnad), och filmens klass när registret har flera. */
export function sekvensernasNoter(sekvenser: readonly Pick<SekvensRad, "sekvens" | "skrivs" | "eget" | "klass">[]): Map<string, string> {
  const bord = bordetsSkillnad(sekvenser), klass = klassernasSkillnad(sekvenser), ut = new Map<string, string>();
  for (const s of sekvenser) {
    const text = [bord.get(s.sekvens), klass.get(s.sekvens)].filter(Boolean).join(" · ");
    if (text) ut.set(s.sekvens, text);
  }
  return ut;
}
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
 * Ett klipp han själv har gett ett namn ("tveksam") heter det, med rörelsen och filmen under.
 */
export function tagningen(k: KlippRad, sekvensensKlipp: readonly Pick<KlippRad, "rorelse">[]): { namn: string; om: string } {
  const film = urFilmen(k), rorelse = k.rorelsensNamn;
  if (k.namn) return { namn: `”${k.namn}”`, om: [rorelse, film, klippetsLangd(k)].filter(Boolean).join(" · ") };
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
