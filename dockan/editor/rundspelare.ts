import {ankaret, type Del, type Foljd, type Namngiven} from './rorelse.ts';
import type {Runddel} from './rundprov.ts';

/** Samma rörelse kan spelas flera gånger i en runda. Indexet avser den spelade sekvensen. */
export function rundklipp(plan: readonly Runddel[], foljd: Foljd, rorelser: readonly Namngiven[]) {
  const sekvens = foljd.sekvens;
  const filer = plan.flatMap(d => d.filer);
  if (!sekvens || filer.length !== foljd.delar.length || filer.some((n, i) => n !== sekvens.rorelser[i] || n !== rorelser[i]?.namn)) {
    throw Error('Rundans plan och de spelade rörelserna har olika ordning.');
  }
  let index = 0;
  return plan.flatMap((stadium, grupp) => stadium.filer.map(() => {
    const i = index++, motion = rorelser[i].rorelse;
    const slut = sekvens.klipp[i] === null ? ankaret(motion, 'slut') : ankaret(rorelser[i + 1].rorelse, 'borjan');
    return {grupp, fran: ankaret(motion, 'borjan').namn, till: slut.namn};
  }));
}

/** Skarven delas av båda klippen. Där börjar nästa rörelse, precis som i Kartan. */
export function klippVid(delar: readonly Del[], tid: number) {
  const i = delar.findIndex(d => tid < d.till - 1e-8);
  return i < 0 ? delar.length - 1 : i;
}
