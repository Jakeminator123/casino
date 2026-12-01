import {labUrl} from "./lab.ts";

export type Kallsegment = {
  id: string; kalla: "danilo" | "frasse"; hand: "H" | "V" | "huvud"; kat: string;
  franSekund: number; tillSekund: number; saker: string; syns: number | null;
  spelbar: boolean; orsak?: string; plats?: string | number | null; kort?: number | null;
};

export const KALLOR = {danilo: "Danilo", frasse: "Frasse"} as const;
export const KROPPSDEL = {H: "Höger hand", V: "Vänster hand", huvud: "Huvud"} as const;
export const SAKERHET: Record<string, string> = {hog: "Hög säkerhet", mellan: "Medelhög säkerhet", lag: "Låg säkerhet", kant: "Okänd start eller avslut"};
const kategorier: Record<string, string> = {
  GIV: "Ge till en spelare", "GIV-EGET": "Ge till dealern", DRA: "Dra kort", "TILL-SKON": "Till skon",
  HEM: "Tillbaka till vilan", "BYT-VILA": "Byta viloläge", PEKA: "Peka", SVEP: "Svepa", "KORT-IN": "Samla in kort",
  RATTA: "Rätta kort", SKON: "Sköta skon", ANNAT: "Annan rörelse", VILA: "Vila", VANTA: "Vänta", STOPP: "Stopp",
  KAMERAN: "Se mot kameran", BORDET: "Se mot bordet", "MOT-SKON": "Se mot skon", "MOT-LADAN": "Se mot lådan", OKANT: "Okänd riktning",
};
export const kategorinamn = (kat: string) => kategorier[kat] ?? kat;

export function filmtid(sekund: number): string {
  const ms = Math.round(sekund * 1000), minuter = Math.floor(ms / 60000);
  return minuter + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0") + "," + String(ms % 1000).padStart(3, "0");
}

export function kortplats(s: Kallsegment): string {
  if (s.plats == null) return "";
  const stol = s.plats === "D" ? "Dealern" : `Plats ${s.plats}`;
  return s.kort ? `${stol}, kort ${s.kort}` : stol;
}

type Filter = {kalla: string; hand: string; kat: string; text: string; spelbara: boolean; sort: string};
export function filtreraKallsegment(alla: readonly Kallsegment[], f: Filter): Kallsegment[] {
  const sök = f.text.trim().toLocaleLowerCase("sv").split(/\s+/).filter(Boolean);
  const resultat = alla.filter(s => {
    if ((f.kalla && s.kalla !== f.kalla) || (f.hand && s.hand !== f.hand) || (f.kat && s.kat !== f.kat) || (f.spelbara && !s.spelbar)) return false;
    const ord = [s.id, s.kat, kategorinamn(s.kat), KALLOR[s.kalla], KROPPSDEL[s.hand], kortplats(s)].join(" ").toLocaleLowerCase("sv");
    return sök.every(q => ord.includes(q));
  });
  const namn = (s: Kallsegment) => f.sort === "kalla" ? KALLOR[s.kalla] : f.sort === "hand" ? KROPPSDEL[s.hand] : f.sort === "kat" ? kategorinamn(s.kat) : "";
  return resultat.sort((a, b) => namn(a).localeCompare(namn(b), "sv") || a.franSekund - b.franSekund || a.id.localeCompare(b.id, "sv", {numeric: true}));
}

export function oppnaKallsegment(s: Kallsegment): string | null {
  return s.spelbar ? "/dockan/?" + new URLSearchParams({docka: "grund", kallsegment: s.id}) : null;
}

export async function lasKallsegment(signal: AbortSignal): Promise<Kallsegment[]> {
  const response = await fetch(labUrl("/api/kallsegment"), {signal});
  if (!response.ok) throw Error(`Källsegmenten kunde inte hämtas (HTTP ${response.status}).`);
  const data = await response.json() as {segment: Kallsegment[]};
  if (!Array.isArray(data.segment)) throw Error("Svaret saknar listan över källsegment.");
  return data.segment;
}
