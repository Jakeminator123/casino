import {ordna, type Handelse} from './ordnare.ts';
import type {Samling} from './dockval.ts';

/** Counts are in table order D, P1 … P7. The caller supplies the game events. */
export const EXEMPELRUNDA = '23000400';
export const RUNDLAGEN = ['vanlig', 'alla-tjocka', 'dealer-blackjack'] as const;
export type Rundlage = typeof RUNDLAGEN[number];
export function rundval(text: string, lage: string) {
  if (!/^[2-7][02-7]{7}$/.test(text) || !/[2-7]/.test(text.slice(1))) throw Error('Välj 2–7 kort hos dealern och minst en spelare med 2–7 kort.');
  if (!RUNDLAGEN.some(l => l === lage)) throw Error('Rundans avslut är okänt.');
  const antal = [...text].map(Number), platser = antal.flatMap((n, p) => p && n ? [p] : []);
  if (lage === 'dealer-blackjack' && antal.some(n => n > 2)) throw Error('När dealern visar blackjack direkt har varje aktiv hand två kort.');
  if (lage === 'alla-tjocka' && (antal[0] !== 2 || platser.some(p => antal[p] < 3))) throw Error('När alla spelare har blivit för tjocka har varje spelare minst tre kort och dealern stannar med två.');
  return {antal, platser};
}

export type Runddel = {namn: string; fran: string; till: string; filer: string[]};
export function byggRundprov(text: string, lage: string, docka: string, samling: Samling, finns: ReadonlySet<string>) {
  const {antal, platser} = rundval(text, lage);
  const delar: Runddel[] = [];
  const moment = (id: string, fran: string, till: string, plats?: string) => {
    const m = samling.moment?.find(m => m.id === id && m.fran === fran && m.till === till && (!plats || m.plats === plats) && finns.has(m.fil));
    if (!m) throw Error(`Rörelsen ${id} mellan ${fran} och ${till}${plats ? ' vid '+plats : ''} saknas för ${docka}.`);
    return m.fil;
  };
  const giv = (handelser: Handelse[], foreBeslut = false) => {
    const r = ordna(handelser, {docka, finns, samling});
    if (r.saknas.length || r.kort !== handelser.length || !r.steg.length) throw Error(r.saknas.map(s => s.vad).join(' ') || 'En giv saknas.');
    // At the shoe, the measured transition goes straight into the decision pose.
    const sist = r.steg.at(-1)!;
    if (foreBeslut && sist.vad === 'hem' && sist.fran.namn === 'A2.3' && sist.till.namn === 'A1') r.steg.pop();
    return {filer:r.steg.map(s => s.rorelse), till:r.steg.at(-1)!.till.namn!};
  };
  const kort = (till: number | 'D', nr: number): Handelse => ({slag:'kort', till, kort:nr});
  const del = (namn: string, fran: string, till: string, filer: string[]) => delar.push({namn, fran, till, filer});
  const oppning = [1, 2].flatMap(n => [...platser.map(p => kort(p,n)), kort('D',n)]);
  const start = giv(oppning, lage !== 'dealer-blackjack');
  del('Öppningsgiv', 'A1', start.till, start.filer);
  let star = start.till;
  if (lage !== 'dealer-blackjack') {
    for (const p of platser) {
      const beslut = [];
      if (star === 'A1') beslut.push(moment('TILL-SKON','A1','A2.3'));
      if (star !== 'A1V') beslut.push(moment('TILL-VILAN','A2.3','A1V'));
      beslut.push(moment('PEKA','A1V','A1V','P'+p));
      const till = antal[p] > 2 || p === platser.at(-1) ? 'A1' : 'A1V';
      if (till === 'A1') beslut.push(moment('BYT-VILA','A1V','A1'));
      del('Beslut vid plats '+p, star, till, beslut);
      star = till;
      if (antal[p] > 2) {
        const extra = giv(Array.from({length:antal[p]-2}, (_, i) => kort(p, i+3)));
        del('Extrakort till plats '+p, star, extra.till, extra.filer);
        star = extra.till;
      }
    }
  }
  if (lage !== 'alla-tjocka') {
    del('Vänd dealerns dolda kort', 'A1', 'A1', [moment('VAND-EGET','A1','A1')]);
    if (antal[0] > 2) {
      const extra = giv(Array.from({length:antal[0]-2}, (_, i) => kort('D', i+3)));
      del('Dealerns extrakort', 'A1', extra.till, extra.filer);
    }
  }
  del('Samla till slasken', 'A1', 'A1S', [moment('KORT-IN','A1','A1S')]);
  del('Tillbaka till vilan', 'A1S', 'A1', [moment('BYT-VILA','A1S','A1')]);
  return delar;
}
