// Speglas inspelningar görs om av sig själva (Jakob 2026-11-30: det som räknas fram ska vara "självförsörjande och
// automatiskt ersatt"). Spegla visar dockans inspelning av en rörelse bredvid filmen, och en inspelning som är äldre än
// rörelsen visas inte, eftersom den inte längre visar det dockan gör. Förr filmades de om för hand, så efter varje
// ombygge av rörelserna stod sidan tom. Nu köar vägen /api/spegla (spegla-routes.ts) varje rörelse vars inspelning
// saknas, är för gammal eller inte passar, och den här kön filmar dem en i taget med dockan/verktyg/titta.ts genom
// livebordets kamera, som tar låset för headless Chrome självt. Bara studions server på den här datorn kör den; ett test
// ger sin egen kö.
//
// En version av en rörelse filmas en gång: föll körningen, eller gick den igenom utan att ge en inspelning som passar,
// vilar rörelsen en stund, och sidan får veta varför (Lage.fel; spegla-routes.ts säger det för given). En ny version av
// rörelsen filmas genast. Förr kastades titta.ts utskrift, en körning som föll syntes ingenstans, och en inspelning som
// inte passade gjordes om vid varje fråga.
import {spawn} from 'node:child_process';
import path from 'node:path';

/** En rörelse att filma: dockan, rörelsen, och rörelsefilens ändringstid (en ny version filmas genast, också när den förra nyss gjordes). */
export type Filmning = {docka: string; rorelse: string; andrad?: number; marke?: string};
export function spegelnsFilmstam(f: Filmning) {
  return `live-lyft-${f.docka}-${f.rorelse}${f.marke ? '-' + f.marke : ''}-hela`;
}
/** En körnings slut: koden titta.ts slutade med (0: klippet ligger i dockan/inspelningar/), och dess utskrift. */
export type Korning = {kod: number; utskrift: string};
/** Rörelsens inspelning: på väg (i kön eller filmas nu), eller vilar efter en körning nyss; fel är skälet när körningen föll. */
export type Lage = {filmas: true} | {filmas: false; fel: string | null};

const CASINO = path.resolve(import.meta.dirname, '../..');
/** Porten för editorns egen server under de här körningarna (titta.ts --port): ingen annans. */
const PORT = '4329';
/** Namn som de står i rörelsefilernas namn: små bokstäver, siffror och bindestreck. */
const NAMN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Så länge vilar en version av en rörelse efter sin körning, innan den köas igen (annars köas den om vid varje fråga). */
const VILA = 10 * 60_000;
/** Så mycket av utskriften som hålls: skälet står i slutet. */
const UTSKRIFT = 8000;

const ko: Filmning[] = [], vantar = new Set<string>(), gjorda = new Map<string, {at: number; andrad: number; marke?: string; fel: string | null}>();
let gar = false;
const id = (f: Filmning) => `${f.docka}/${f.rorelse}`;

/**
 * Skälet i en körnings utskrift: felets egen rad (Node skriver "Error: <skäl>" för ett fel som inte fångas), annars den
 * sista raden som inte hör till stacken, annars koden.
 */
export function skalUr(utskrift: string, kod: number): string {
  const rader = utskrift.split(/\r?\n/).map(r => r.trim()).filter(Boolean);
  const fel = rader.findLast(r => /^[A-Za-z]*Error\b[^:]*: /.test(r));
  if (fel) return fel.replace(/^Error: /, '').slice(0, 400);
  const sista = rader.findLast(r => !/^at\s/.test(r) && !/^Node\.js v/.test(r) && !/^\^+$/.test(r));
  return sista ? sista.slice(0, 400) : `titta.ts slutade med kod ${kod}`;
}

/** Filmar en rörelse med titta.ts, och håller slutet av dess utskrift (förr kastades den). */
const filma = (f: Filmning) => new Promise<Korning>(klar => {
  let utskrift = '';
  const las = (b: Buffer) => { utskrift = (utskrift + b.toString('utf8')).slice(-UTSKRIFT); };
  const p = spawn(process.execPath, ['dockan/verktyg/titta.ts', '--docka', f.docka, '--giv', `lyft-${f.docka}-${f.rorelse}`, '--spela-in', 'hela', '--filmnamn', spegelnsFilmstam(f), '--kamera', 'spel', '--port', PORT],
    {cwd: CASINO, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
  p.stdout.on('data', las); p.stderr.on('data', las);
  p.on('error', e => klar({kod: 1, utskrift: `${utskrift}\nError: ${e.message}`}));
  p.on('close', kod => klar({kod: kod ?? 1, utskrift}));
});

async function kor(med: (f: Filmning) => Promise<Korning>, nu: () => number) {
  gar = true;
  while (ko.length) {
    const f = ko.shift()!, k = await med(f).catch((e: Error): Korning => ({kod: 1, utskrift: `Error: ${e.message}`}));
    const fel = k.kod ? skalUr(k.utskrift, k.kod) : null;
    if (fel) console.error(`Spegla: dockans inspelning av ${id(f)} föll: ${fel}`);
    vantar.delete(id(f));
    gjorda.set(id(f), {at: nu(), andrad: f.andrad ?? 0, marke: f.marke, fel});
  }
  gar = false;
}

/**
 * Köar en inspelning av dockans rörelse och säger hur det står till med den: på väg när den står i kön eller filmas just
 * nu; vilar när samma version av rörelsen kördes nyss (fel: skälet när körningen föll; null när den gick igenom, och
 * vägen säger då vad som är fel med inspelningen); null för ett namn som inte är en rörelses. `med` och `nu` är för provet.
 */
export function koa(f: Filmning, med: (f: Filmning) => Promise<Korning> = filma, nu: () => number = Date.now): Lage | null {
  if (!NAMN.test(f.docka) || !NAMN.test(f.rorelse) || (f.marke !== undefined && !/^[0-9a-f]{14}$/.test(f.marke))) return null;
  const k = id(f), forra = gjorda.get(k);
  if (vantar.has(k)) return {filmas: true};
  if (forra && forra.marke === f.marke && forra.andrad === (f.andrad ?? 0) && nu() - forra.at < VILA) return {filmas: false, fel: forra.fel};
  vantar.add(k); ko.push(f);
  if (!gar) void kor(med, nu);
  return {filmas: true};
}
