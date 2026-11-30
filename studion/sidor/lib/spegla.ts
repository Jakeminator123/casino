// Spegla (/spegla/, components/spegla/): svaret från GET /api/spegla (studion/server/spegla-routes.ts) och de rena räkningarna sidan
// gör med det: vilken ruta i Youtubefilmen en ruta i vår vy svarar mot (tiden står i svaret, ur lyftets data), vilken tid en
// video ställs på för att visa en ruta, och var bordsbilden sitter i filmens bild. Filmens adress kommer med svaret; den
// står aldrig här.
import { labUrl } from "./lab.ts";

export type VarVy = { id: string; namn: string; url: string };
export type Giv = {
  id: string;
  docka: string;
  namn: string;
  fps: number;
  rutor: number;
  /** Filmens sekund för vår ruta k. */
  tider: number[];
  /** Den sista ruta som har en egen ruta i lyftet; därefter står filmen still. */
  lyftetTill: number;
  marken: { skon?: number; bytet?: number; ligger?: number };
  /** Givet är dockans samlings förval för sin plats: det Dockan visar för platsen. */
  forval?: boolean;
  /** Dockans inspelning av given görs just nu: sidan säger det, också när given inte har något annat att visa (var tom). */
  filmas?: boolean;
  /** Varför dockans inspelning av given inte finns: körningen föll, eller den passar inte. Sidan säger det. */
  fel?: string | null;
  var: VarVy[];
};
export type Film = { url: string; bredd: number; hojd: number; fps: number; ruta: { x: number; y: number; bredd: number; hojd: number } };
/**
 * filmas: how many of the doll's recordings are being made again right now (missing, older than the motion, or not
 * fitting). filmFel: why the film is on the computer but cannot be shown (its table picture does not read).
 */
export type Spegling = { film: Film | null; filmFel?: string | null; givar: Giv[]; filmas?: number };

/** Så ofta sidan frågar igen medan dockans inspelningar görs, tills de finns. */
export const FRAGA_IGEN_MS = 5000;

export async function getSpegling(): Promise<Spegling> {
  const response = await fetch(labUrl("/api/spegla"), { cache: "no-store" }).catch(() => null);
  const body = (await response?.json().catch(() => null)) as (Spegling & { error?: string }) | null;
  if (!response?.ok || !body || !Array.isArray(body.givar)) throw new Error(body?.error ?? "Speglingen kunde inte läsas.");
  return body;
}

/**
 * Ett nytt svar med det som inte har ändrats kvar som det var (filmen och varje giv som är lika): sidan frågar igen medan
 * inspelningar görs, och en giv som spelar ska inte börja om för att svaret kom på nytt.
 */
export function behall(forr: Spegling, nu: Spegling): Spegling {
  const lika = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const givar = nu.givar.map((g) => { const f = forr.givar.find((x) => x.id === g.id); return f && lika(f, g) ? f : g; });
  return { ...nu, film: forr.film && lika(forr.film, nu.film) ? forr.film : nu.film, givar };
}

export const clampRuta = (giv: Giv, k: number) => Math.max(0, Math.min(giv.rutor - 1, Math.round(k)));
/** Youtubefilmens egen ruta för vår ruta k. */
export const filmRuta = (giv: Giv, film: Film, k: number) => Math.round(giv.tider[clampRuta(giv, k)] * film.fps);
/** Filmens sekund för vår ruta k, som datan har den. */
export const filmSekund = (giv: Giv, k: number) => giv.tider[clampRuta(giv, k)];
/** Tiden en video ställs på för att visa sin ruta n: mitt i rutan, så att avrundningen aldrig ger grannen. */
export const mittI = (n: number, fps: number) => (n + 0.5) / fps;

/** Bordsbilden i filmens bild: videon görs större och flyttas så att bordsbildens ruta fyller rutan (procent av rutan). */
export function beskarning(film: Film): { width: string; height: string; left: string; top: string } {
  const { ruta } = film;
  return {
    width: `${(film.bredd / ruta.bredd) * 100}%`,
    height: `${(film.hojd / ruta.hojd) * 100}%`,
    left: `${(-ruta.x / ruta.bredd) * 100}%`,
    top: `${(-ruta.y / ruta.hojd) * 100}%`,
  };
}

/**
 * Givet adressen pekar på: ?giv=grund-p4-danilo, eller ?docka=grund&plats=4 som i Dockan (grunddockans giv dit: samlingens
 * förval, det Dockan visar för platsen, och annars den första varianten); annars den första.
 */
export function valdGiv(givar: readonly Giv[], params: URLSearchParams): Giv | null {
  const giv = params.get("giv"), docka = params.get("docka"), plats = params.get("plats");
  const tillPlatsen = (g: Giv) => !!docka && !!plats && (g.id === `${docka}-p${plats}` || g.id.startsWith(`${docka}-p${plats}-`));
  return givar.find((g) => g.id === giv) ?? givar.find((g) => tillPlatsen(g) && g.forval) ?? givar.find(tillPlatsen) ?? givar.find((g) => docka && g.docka === docka) ?? givar[0] ?? null;
}

/** Svensk decimal med tre siffror: 137.983 → "137,983". */
export const sekunder = (t: number) => t.toFixed(3).replace(".", ",");
