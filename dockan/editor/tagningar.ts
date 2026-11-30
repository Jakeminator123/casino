// Tagningarna i editorns server (server.ts): han sparar det han har ställt in ovanpå en rörelse under ett namn, öppnar det
// igen, sparar om det och tar bort det. En tagning är en liten text (tagning.ts säger formen) i dockan/tagningar/<namn>.json;
// filmens egen, som den var när filmen gjordes, ligger bredvid filmen (inspelning.ts skriver den). Rörelserna skrivs aldrig
// härifrån. Varje text prövas mot formen innan den skrivs, och skrivs under ett tillfälligt namn som byter namn när den är
// hel. Att ta bort går lagrets väg (lagret/radera.ts, repots enda sätt att radera, med kvitto). En tagning Git har står fast
// (lagrets regel: det Git har raderas inte från studion): den skrivs inte över och tas inte bort härifrån, och hans ändring av
// den sparas som en egen tagning bredvid. Ren nog att prövas utan server (dockan/tester/editor-tagning.test.ts).
//   GET  /tagning/                 {tagningar: [{namn, titel, docka, sparad, fast}], filmer: [{film, titel, docka, kamera, gjord}], trasiga}
//   GET  /tagning/<namn>           {tagning, fast}
//   POST /tagning/<namn>           {tagning, ny}: sparar; ny: true vägrar skriva över en som finns (409); en som står fast vägras alltid (423)
//   POST /tagning/<namn>/bort      tar bort den (lagret/radera.ts)
//   GET  /tagning/film/<film>      {tagning}: tagningen som filmen spelades in med
import {randomBytes} from 'node:crypto';
import {mkdir, readFile, readdir, rename, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {gitHar} from '../../lagret/karta.ts';
import {radera} from '../../lagret/radera.ts';
import {INSPELNINGAR, type Svar} from './inspelning.ts';
import {BREDVID, lasTagning, namnfel, somText, type Tagning} from './tagning.ts';

/** Mappen tagningarna ligger i, från casino-mappen (lagret/karta.ts har stället). */
export const TAGNINGAR = 'dockan/tagningar/';
/** Vem kvittot över en radering säger att det var: sidan, där ett klick kan vara hans eller ett verktygs. */
export const VEM_RADERAR = 'sidan Dockan';
/** Så många filmers tagningar listan tar med, de senaste först. */
const FILMER_MEST = 40;
const FILM = /^[a-z0-9][a-z0-9-]*$/;

/**
 * Tagningarna under `rot` (casino-mappen), i dockan/tagningar/, och filmernas i `klipp` (från rot). `git` säger vilka filer i
 * mappen som står fast (förval: de Git har, lagret/karta.ts gitHar); `klocka` ger tiden (ett prov ställer dem).
 */
export function tagningar(rot: string, {klipp = INSPELNINGAR, git = (mapp: string) => gitHar(rot, [mapp]), klocka = () => new Date()}: {klipp?: string; git?: (mapp: string) => ReadonlySet<string>; klocka?: () => Date} = {}) {
  const mapp = TAGNINGAR, fil = (namn: string) => `${mapp}${namn}.json`, full = (rel: string) => path.join(rot, rel);
  const fasta = () => git(mapp.replace(/\/$/, ''));
  /** En fils tagning, eller varför den inte går att läsa; null när filen inte finns. */
  const lasFil = async (rel: string): Promise<{tagning: Tagning; fel: null} | {tagning: null; fel: string} | null> => {
    let text: string; try { text = await readFile(full(rel), 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
    try { return lasTagning(JSON.parse(text)); } catch { return {tagning: null, fel: 'den är inte läsbar text'}; }
  };
  return {
    /** Allt han kan öppna: de sparade, efter namn, och de senaste filmernas. En fil som inte håller står i `trasiga`, med varför. */
    async lista(): Promise<Svar> {
      const namn = (await readdir(full(mapp)).catch(() => [] as string[])).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(n => !namnfel(n)).sort();
      const star = namn.length ? fasta() : new Set<string>(), sparade: unknown[] = [], trasiga: string[] = [];
      for (const n of namn) { const r = await lasFil(fil(n)); if (!r) continue; if (!r.tagning) { trasiga.push(`${n}: ${r.fel}`); continue; }
        sparade.push({namn: n, titel: r.tagning.titel || n, docka: r.tagning.docka, sparad: r.tagning.sparad, fast: star.has(fil(n))}); }
      const bredvid = (await readdir(full(klipp)).catch(() => [] as string[])).filter(f => f.endsWith(BREDVID) && FILM.test(f.slice(0, -BREDVID.length)));
      const medTid = await Promise.all(bredvid.map(async f => ({f, tid: (await stat(full(klipp + f)).catch(() => null))?.mtimeMs ?? 0})));
      const filmer: unknown[] = [];
      for (const {f, tid} of medTid.sort((a, b) => b.tid - a.tid).slice(0, FILMER_MEST)) { const r = await lasFil(klipp + f); if (r?.tagning) filmer.push({film: f.slice(0, -BREDVID.length), titel: r.tagning.titel, docka: r.tagning.docka, kamera: r.tagning.kamera.namn, gjord: new Date(tid).toISOString()}); }
      return {kod: 200, data: {tagningar: sparade, filmer, trasiga}};
    },
    async las(namn: string): Promise<Svar> {
      const fel = namnfel(namn); if (fel) return {kod: 400, text: fel};
      const r = await lasFil(fil(namn));
      if (!r) return {kod: 404, text: `Det finns ingen tagning som heter ${namn}.`};
      if (!r.tagning) return {kod: 500, text: `Tagningen ${namn} går inte att läsa: ${r.fel}.`};
      return {kod: 200, data: {tagning: {...r.tagning, namn}, fast: fasta().has(fil(namn))}};
    },
    /** Tagningen som filmen `film` (namnet utan .mp4) spelades in med. */
    async filmens(film: string): Promise<Svar> {
      if (!FILM.test(film) || film.length > 120) return {kod: 400, text: 'Filmens namn håller inte.'};
      const r = await lasFil(`${klipp}${film}${BREDVID}`);
      if (!r) return {kod: 404, text: 'Den filmen har ingen tagning sparad bredvid sig.'};
      if (!r.tagning) return {kod: 500, text: `Filmens tagning går inte att läsa: ${r.fel}.`};
      return {kod: 200, data: {tagning: r.tagning}};
    },
    /** Sparar tagningen under `namn`. `ny`: det ska inte finnas någon med namnet (annars 409, så att ingen skrivs över av misstag). */
    async spara(namn: string, varde: unknown, ny: boolean): Promise<Svar> {
      const fel = namnfel(namn); if (fel) return {kod: 400, text: fel};
      const r = lasTagning(varde); if (!r.tagning) return {kod: 400, text: `Tagningen håller inte: ${r.fel}.`};
      const mal = full(fil(namn)), finns = await stat(mal).then(() => true, () => false);
      // En som står fast skrivs aldrig över: hans ändring blir en egen tagning bredvid den.
      if (finns && fasta().has(fil(namn))) return {kod: 423, text: 'Den tagningen står fast och skrivs inte över. Spara din under ett annat namn, så ligger den bredvid.'};
      if (ny && finns) return {kod: 409, text: `Det finns redan en tagning som heter ${r.tagning.titel || namn}.`};
      const tagning: Tagning = {...r.tagning, namn, titel: r.tagning.titel || namn, sparad: klocka().toISOString()};
      await mkdir(path.dirname(mal), {recursive: true});
      const temp = `${mal}.${randomBytes(5).toString('hex')}.tmp`;
      try { await writeFile(temp, somText(tagning), {flag: 'wx'}); await rename(temp, mal); } finally { await rm(temp, {force: true}); }
      return {kod: 200, data: {tagning, fast: false}};
    },
    /** Tar bort tagningen, lagrets väg: det som står fast (Git har det) vägras, och kvittot säger att det var sidan. */
    async taBort(namn: string): Promise<Svar> {
      const fel = namnfel(namn); if (fel) return {kod: 400, text: fel};
      if (!await stat(full(fil(namn))).then(() => true, () => false)) return {kod: 404, text: `Det finns ingen tagning som heter ${namn}.`};
      if (fasta().has(fil(namn))) return {kod: 423, text: 'Den tagningen står fast och tas inte bort härifrån.'};
      const svar = await radera(rot, fil(namn), {andra: true, vem: VEM_RADERAR});
      if (svar.vagrat) return {kod: 409, text: `Tagningen togs inte bort: ${svar.vagrat}`};
      return {kod: 200, data: {borta: namn}};
    },
  };
}
