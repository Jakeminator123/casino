import {bilden, kortetISkon, nastaKortet, type Card, type Foljd, type Frame} from './rorelse.ts';

type AktivtKort = {lage: 'i handen'; centrum: number[]; normal: number[]; langsaxel: number[]; hander: ('R' | 'L')[]};
export type Spelkortlage =
  | {sakert: false; friVaxling: false; orsak: string}
  | {
      sakert: true;
      paFilten: string[];
      iHanden: number;
      iSlasken: number;
      kortMedRyggUpp?: string[];
      aktivtKort?: AktivtKort;
      kortIBuntenIHanden?: string[];
      kortIBuntenISlasken?: string[];
      ryggUppIHandbunten?: string[];
      ryggUppISlasken?: string[];
    };

const sko = kortetISkon();
const okant = (orsak: string): Spelkortlage => ({sakert: false, friVaxling: false, orsak});
const ryggUpp = (plats: Map<string, boolean>) => [...plats.keys()].filter(k => plats.get(k)).sort();

/** En sekvens visar sitt nedlagda kort som rörelsens eget fram till nästa ruta. Jämför
 * med just dess kommande sparade kort, även vid en svans som håller kvar kortet i vila. */
function sammaLandning(kort: Card, lagd: Card) {
  return Math.hypot(...kort.c.map((v, i) => v - lagd.c[i])) < 0.00015
    && Math.abs(kort.n[1]) > 0.999 && kort.n[1] * lagd.n[1] > 0.999;
}

/** Kort i den faktiskt spelade scenrutan, före eventuell personfilmsbehandling.
 * En okänd identitet, ett kort som fortfarande faller eller en olöst övergång ger ingen fri skarv. */
export function kortlageVid(foljd: Foljd, ruta: number, visad?: Frame): Spelkortlage {
  const sekvens = foljd.sekvens;
  if (!sekvens || !Number.isInteger(ruta) || ruta < 0 || ruta >= foljd.frames.length) return okant('Rutan saknas i den spelade sekvensen.');
  const f = visad ?? bilden(foljd, ruta / foljd.fps).frame;
  const filt = new Map<string, boolean>(), hand = new Map<string, boolean>(), lada = new Map<string, boolean>();
  const sett = new Set<string>();
  const lagg = (grupp: Map<string, boolean>, id: string | undefined, rygg: boolean) => {
    if (!id || sett.has(id)) return false;
    sett.add(id);
    grupp.set(id, rygg);
    return true;
  };
  for (const k of sekvens.lagda) {
    if (k.ruta <= ruta && (k.tillRuta === undefined || ruta < k.tillRuta) && !lagg(filt, k.plats, k.kort.n[1] < 0))
      return okant('Ett liggande kort saknar en entydig plats.');
  }
  let aktivtKort: AktivtKort | undefined;
  if (nastaKortet(f.card, sko)) {
    const nasta = sekvens.lagda.find(k => k.ruta > ruta);
    // Ett annat aktivt kort kan råka passera samma punkt senare i rundan.
    const nyttKort = sekvens.borjar.find(i => i > ruta);
    if (nasta && (nyttKort === undefined || nasta.ruta <= nyttKort) && sammaLandning(f.card, nasta.kort)) {
      if (!lagg(filt, nasta.plats, f.card.n[1] < 0)) return okant('Det aktiva kortet saknar en entydig plats på filten.');
    } else {
      const hander = (['R', 'L'] as const).filter(s => foljd.held[ruta][s] > 0);
      if (!hander.length) return okant('Det aktiva kortet ligger varken på en verifierad plats eller i ett känt grepp.');
      aktivtKort = {lage:'i handen', centrum:f.card.c, normal:f.card.n, langsaxel:f.card.l, hander};
    }
  }
  for (const bunt of f.bord ?? []) {
    if (bunt.slag !== 'kortbunt') continue;
    if (!bunt.kortlagen || bunt.kortlagen.length !== bunt.antal) return okant('Bunten saknar identifierade kortlager.');
    for (const k of bunt.kortlagen) {
      const grupp = bunt.plats === 'hand' ? hand : bunt.plats === 'lada' ? lada : filt;
      if (grupp === filt && (!bunt.plats || bunt.kortlagen.length !== 1 || bunt.plats !== k.kortplats)) return okant('Buntens läge är inte en verifierad kortplats.');
      if (!lagg(grupp, k.kortplats, !!k.rygg)) return okant('Bunten har en okänd eller upprepad kortidentitet.');
    }
  }
  const nedat = ryggUpp(filt), handRygg = ryggUpp(hand), ladaRygg = ryggUpp(lada);
  return {sakert:true, paFilten:[...filt.keys()].sort(), iHanden:hand.size + Number(!!aktivtKort), iSlasken:lada.size,
    ...(nedat.length ? {kortMedRyggUpp:nedat} : {}), ...(aktivtKort ? {aktivtKort} : {}),
    ...(hand.size ? {kortIBuntenIHanden:[...hand.keys()]} : {}), ...(lada.size ? {kortIBuntenISlasken:[...lada.keys()]} : {}),
    ...(handRygg.length ? {ryggUppIHandbunten:handRygg} : {}), ...(ladaRygg.length ? {ryggUppISlasken:ladaRygg} : {})};
}
