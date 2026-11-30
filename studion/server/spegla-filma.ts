// Speglas inspelningar görs om av sig själva (Jakob 2026-11-30: det som räknas fram ska vara "självförsörjande och
// automatiskt ersatt"). Spegla visar dockans inspelning av en rörelse bredvid filmen, och en inspelning som är äldre än
// rörelsen visas inte, eftersom den inte längre visar det dockan gör. Förr filmades de om för hand, så efter varje
// ombygge av rörelserna stod sidan tom. Nu köar vägen /api/spegla (spegla-routes.ts) varje rörelse vars inspelning
// saknas eller är för gammal, och den här kön filmar dem en i taget med dockan/verktyg/titta.ts genom livebordets kamera,
// som tar låset för headless Chrome självt. Bara studions server på den här datorn kör den; ett test ger sin egen kö.
import {spawn} from 'node:child_process';
import path from 'node:path';

export type Filmning = {docka: string; rorelse: string};

const CASINO = path.resolve(import.meta.dirname, '../..');
/** Porten för editorns egen server under de här körningarna (titta.ts --port): ingen annans. */
const PORT = '4329';
/** Namn som de står i rörelsefilernas namn: små bokstäver, siffror och bindestreck. */
const NAMN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Så länge väntar en rörelse efter en körning som föll, innan den köas igen (annars köas den om vid varje fråga). */
const VILA_EFTER_FEL = 10 * 60_000;

const ko: Filmning[] = [], vantar = new Set<string>(), fallna = new Map<string, number>();
let gar = false;
const id = (f: Filmning) => `${f.docka}/${f.rorelse}`;

/** Filmar en rörelse: koden titta.ts slutar med (0: klippet ligger i dockan/inspelningar/). */
const filma = (f: Filmning) => new Promise<number>(klar => {
  const p = spawn(process.execPath, ['dockan/verktyg/titta.ts', '--docka', f.docka, '--giv', `lyft-${f.docka}-${f.rorelse}`, '--spela-in', 'hela', '--kamera', 'spel', '--port', PORT],
    {cwd: CASINO, stdio: 'ignore', windowsHide: true});
  p.on('error', () => klar(1)); p.on('exit', kod => klar(kod ?? 1));
});

async function kor(med: (f: Filmning) => Promise<number>, nu: () => number) {
  gar = true;
  while (ko.length) {
    const f = ko.shift()!, kod = await med(f).catch(() => 1);
    vantar.delete(id(f));
    if (kod) fallna.set(id(f), nu()); else fallna.delete(id(f));
  }
  gar = false;
}

/**
 * Köar en inspelning av dockans rörelse. Sant när den står i kön eller filmas just nu; falskt för ett namn som inte är
 * en rörelses, och för en rörelse vars förra körning föll nyss. `med` och `nu` är för provet.
 */
export function koa(f: Filmning, med: (f: Filmning) => Promise<number> = filma, nu: () => number = Date.now): boolean {
  if (!NAMN.test(f.docka) || !NAMN.test(f.rorelse)) return false;
  const k = id(f);
  if (vantar.has(k)) return true;
  if (nu() - (fallna.get(k) ?? -Infinity) < VILA_EFTER_FEL) return false;
  vantar.add(k); ko.push(f);
  if (!gar) void kor(med, nu);
  return true;
}
