import type {Frame} from './rorelse.ts';

type Kortlage = {paFilten: string[]; iHanden: number; iSlasken: number};
export type Insamlingsklipp = {
  plats: string; franRuta: number; tillRuta: number; fore: Kortlage; efter: Kortlage; slappRuta?: number;
};

/** Klipp samma tagning efter sista upptaget på varje plats. Gränsrutan tillhör båda klippen. */
export function delaInsamlingen(frames: readonly Frame[], fran: number, till: number, kort: readonly string[]): Insamlingsklipp[] {
  if (!kort.length) return [];
  const platser = new Set(kort.map(k => k.split('.')[0]));
  const resultat: Insamlingsklipp[] = [];
  let start = fran;
  let fore: Kortlage = {paFilten: [...kort].sort(), iHanden: 0, iSlasken: 0};
  let lage = fore, slappRuta: number | undefined;
  for (let ruta = fran; ruta <= till; ruta++) {
    const bord = frames[ruta].bord;
    // Rundans första skarvruta visar fortfarande korten som givens lagda kort.
    if (!bord?.length) continue;
    const paFilten = bord.flatMap(b => b.plats && kort.includes(b.plats) ? [b.plats] : []).sort();
    const iHanden = bord.find(b => b.plats === 'hand')?.antal ?? 0;
    const iSlasken = bord.find(b => b.plats === 'lada')?.antal ?? 0;
    if (paFilten.length + iHanden + iSlasken !== kort.length) throw Error('Fel antal kort vid klippgränsen i ruta '+ruta+'.');
    lage = {paFilten, iHanden, iSlasken};
    for (const plats of platser) {
      if (paFilten.some(k => k.split('.')[0] === plats)) continue;
      resultat.push({plats, franRuta:start, tillRuta:ruta, fore, efter:lage});
      platser.delete(plats);
      start = ruta;
      fore = lage;
    }
    if (iSlasken && slappRuta === undefined) slappRuta = ruta;
  }
  if (platser.size || slappRuta === undefined || lage.iSlasken !== kort.length) throw Error('Insamlingsklippen slutar före slasksläppet.');
  resultat.push({plats:'slask', franRuta:start, tillRuta:till, fore, efter:lage, slappRuta});
  return resultat;
}
