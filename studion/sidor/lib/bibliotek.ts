// Biblioteket (/bibliotek/, components/bibliotek/): allt som lagras i repot, per slag, ur kartan i repots rot (lagret/karta.ts,
// genom GET /api/lager, studion/server/lager-routes.ts), och raderingen (GET /api/lager/fraga, POST /api/lager/radera,
// lagret/radera.ts). Formerna här är kartans, skrivna för studion; storleken och hans ord har en källa var
// (proof-areas.ts sizeWord och hisWord), som Prov och kartan läser. Rena funktioner, ingen DOM.
import { labUrl } from "./lab.ts";
import { sizeWord, type Standing } from "./proof-areas.ts";

export type Anvandning = { ord: string; antal: number; kod: boolean; text: string };
export type Enhet = {
  id: string; plats: string; namn: string; bytes: number; files: number; andrad: string;
  filer: string[]; bild: string | null; anvands: Anvandning[]; gratis: boolean;
  dom?: Standing; utanProv?: boolean; git?: number;
};
export type Plats = {
  id: string; mapp: string; namn: string; slag: string; projekt: string; git: boolean; lasare: string[];
  gratis: boolean; hur?: string; betald?: boolean; visas: "media" | "aldrig"; radera: "ja" | "aldrig"; aldrig?: string; vantar?: boolean; okand?: boolean;
  bytes: number; files: number; enheter: Enhet[];
};
export type ProvInfo = { titel: string | null; omrade: string | null; dom: Standing; bra: number; inteBra: number; fallt: boolean; obesvarat: boolean; domare: string | null; extern: string | null; oenig: boolean };
export type Lager = {
  gjord: string;
  platser: Plats[];
  perSlag: { slag: string; ord: string; bytes: number; files: number; platser: number }[];
  totalt: { bytes: number; files: number; utanPekare: number; utanPekareBytes: number; vantar: number; vantarBytes: number; tillfalligtBytes: number };
  saknas: { register: string; sokvag: string }[];
  prov: Record<string, ProvInfo>;
  /** Raderingar som stoppades och inte rättades av sig själva (lagret/set-aside.ts), i ord. */
  vantar?: Vantar[];
};
/** En radering åt sidan som svepet inte kunde rätta: beslut när den väntar på hans beslut, annars rättas den vid nästa radering. */
export type Vantar = { dir: string; text: string; beslut: boolean };
export type Orsak = { text: string; skyddar: boolean };
export type Fraga = { id: string; namn: string; platsNamn: string; niva: "fri" | "skyddad" | "vagras" | "aldrig"; orsaker: Orsak[]; vagras: string | null; bytes: number; files: number };
/**
 * fel: det som gick fel efter att registren släppt det raderade; kvarAtSidan: filerna ligger då kvar åt sidan (annars är de
 * borta från datorn); vantar: tidigare raderingar åt sidan som svepet inte kunde rätta.
 */
export type Raderat = { id: string; raderat: string[]; bytes: number; vagrat: string | null; fel?: string; kvarAtSidan?: boolean; vantar?: Vantar[] };

async function answer<T>(response: Response | null, what: string): Promise<T> {
  const body = (await response?.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response?.ok || !body) throw new Error(body?.error ?? `${what} kunde inte läsas.`);
  return body;
}
export const getLager = (nytt = false) => fetch(labUrl(`/api/lager${nytt ? "?nytt=1" : ""}`)).catch(() => null).then((r) => answer<Lager>(r, "Biblioteket"));
export const getFraga = (id: string) => fetch(labUrl(`/api/lager/fraga?id=${encodeURIComponent(id)}`)).catch(() => null).then((r) => answer<Fraga>(r, "Frågan"));
/**
 * Flikens id (studion/server/flik-sidan.ts sätter det när sidan öppnar sin ström till servern). Servern räknar klicket som
 * Jakobs bara när en flik med det id:t håller sin ström öppen; en agents sida (?robot=1, headless Chrome) har ingen, och
 * kvittot säger då att det var en agents sida.
 */
export const flik = () => (typeof window !== "undefined" ? (window as { dealerFlik?: string }).dealerFlik ?? null : null);
export const radera = (id: string, andra: boolean) =>
  fetch(labUrl("/api/lager/radera"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, andra, flik: flik() }) }).catch(() => null).then((r) => answer<Raderat>(r, "Raderingen"));
/** Adressen till en fil; liten: en liten bild av den (en ruta ur en film), som rutorna visar. */
export const filUrl = (rel: string, liten = false) => labUrl(`/api/lager/fil?p=${encodeURIComponent(rel)}${liten ? "&liten=1" : ""}`);
/**
 * Varför den lilla bilden av en fil inte kom: servern säger det i sitt svar (lager-routes.ts miniatyr), som en <img> aldrig
 * visar, så rutan frågar en gång till när bilden föll. hamta: för provet.
 */
export async function litenFel(rel: string, hamta: typeof fetch = fetch): Promise<string> {
  const svar = await hamta(filUrl(rel, true)).catch(() => null);
  if (!svar) return "Ingen liten bild: Servern svarar inte.";
  if (svar.ok) return "Den lilla bilden kom men gick inte att visa i webbläsaren.";
  const body = (await svar.json().catch(() => null)) as { error?: unknown } | null;
  return typeof body?.error === "string" ? body.error : `Ingen liten bild (svar ${svar.status}).`;
}

/** Vad en fil är att visa som. */
export const sortAv = (rel: string | null): "bild" | "film" | "modell" | null =>
  !rel ? null : /\.(?:png|jpe?g|webp)$/i.test(rel) ? "bild" : /\.mp4$/i.test(rel) ? "film" : /\.glb$/i.test(rel) ? "modell" : null;

/** En storlek i ord: samma som Prov och kartan (proof-areas.ts sizeWord). */
export const storlek = sizeWord;
/** En dag i ord: "27 nov". */
export const dagOrd = (iso: string) => (iso ? new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }) : "");

/** Text att söka i: små bokstäver utan prickar och ringar, så att "atta" hittar "Åtta". */
export const sokbar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Var en enhet används, i hans ord: sidan i studion som visar den, och filerna som pekar på den. */
export const anvandsOrd = (e: Enhet): string[] => e.anvands.map((a) => a.text);
/** Hans ord om en sak (hisWord), som panelen säger det. */
export const DOM_ORD: Record<Standing, string> = { domt: "Du har sagt ditt", vantar: "Ett kort i Beslut väntar", utan: "Väntar på dig" };
