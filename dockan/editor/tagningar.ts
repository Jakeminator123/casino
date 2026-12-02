// Tagningarna i editorns server (server.ts): han sparar det han har ställt in ovanpå en rörelse under ett namn, öppnar det
// igen, sparar om det och tar bort det. En tagning är en liten text (tagning.ts säger formen) i dockan/tagningar/<namn>.json;
// filmens egen, som den var när filmen gjordes, ligger bredvid filmen (inspelning.ts skriver den). Rörelserna skrivs aldrig
// härifrån. Varje text prövas mot formen innan den skrivs, och skrivs under ett tillfälligt namn som byter namn när den är
// hel. Att ta bort går lagrets väg (lagret/radera.ts, repots enda sätt att radera, med kvitto). En tagning Git har står fast
// (lagrets regel: det Git har raderas inte från studion): den skrivs inte över och tas inte bort härifrån, och hans ändring av
// den sparas som en egen tagning bredvid. Ren nog att prövas utan server (dockan/tester/editor-tagning.test.ts).
// Två flikar (eller två editorer i samma utcheckning) skriver aldrig över varandra utan att få veta det: en tagning skrivs
// en i taget, under utcheckningens lås (lagret/write-lock.ts), och bara över den version sidan byggde på (tagningens
// `sparad`, som scenens utseenden jämförs mot sin senast lästa version), annars 409 med versionen som ligger där.
//   GET  /tagning/                 {version, tagningar: [{namn, titel, docka, sparad, fast}], filmer: [{film, titel, docka, kamera, gjord}], trasiga}
//   GET  /tagning/<namn>           {tagning, fast}
//   POST /tagning/<namn>           {tagning, ny}: sparar. ny: true vägrar skriva över en som finns; annars skrivs bara den
//                                  över vars `sparad` tagningen bär. 409 {fel, sparad}: versionen som ligger där (null: ingen).
//                                  En som står fast vägras alltid (423)
//   POST /tagning/<namn>/bort      tar bort den (lagret/radera.ts)
//   GET  /tagning/film/<film>      {tagning}: tagningen som filmen spelades in med
import {randomBytes} from 'node:crypto';
import {mkdir, readFile, readdir, rename, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {gitHar} from '../../lagret/karta.ts';
import {radera} from '../../lagret/radera.ts';
import {StoreError, withLock} from '../../lagret/write-lock.ts';
import {arProvreferens, provfilmer, type Provfilm} from './server/provtagningar.ts';
import {rorelsensOrd} from './dockval.ts';
import {somKamera} from '../../standarden/kameror.ts';
import {insamlingForUppstallning} from './kortinsamling.ts';
import type {Motion} from './rorelse.ts';
import type {Katalog} from './schemat.ts';
import {INSPELNINGAR, type Svar} from './inspelning.ts';
import {BREDVID, VERSION, inspelningsmarken, lasTagning, namnfel, somText, type Tagning} from './tagning.ts';

/** Mappen tagningarna ligger i, från casino-mappen (lagret/karta.ts har stället). */
export const TAGNINGAR = 'dockan/tagningar/';
/** Låset tagningarna skrivs under (lagret/write-lock.ts: .runtime/locks/), ett för mappen. */
export const LAS = 'dockan/tagningar';
/** Vem kvittot över en radering säger att det var: sidan, där ett klick kan vara hans eller ett verktygs. */
export const VEM_RADERAR = 'sidan Dockan';
const FILM = /^[a-z0-9][a-z0-9-]*$/;

/**
 * Tagningarna under `rot` (casino-mappen), i dockan/tagningar/, och filmernas i `klipp` (från rot). `git` säger vilka filer i
 * mappen som står fast (förval: de Git har, lagret/karta.ts gitHar); `klocka` ger tiden (ett prov ställer dem).
 */
export function tagningar(rot: string, {klipp = INSPELNINGAR, git = (mapp: string) => gitHar(rot, [mapp]), klocka = () => new Date()}: {klipp?: string; git?: (mapp: string) => ReadonlySet<string>; klocka?: () => Date} = {}) {
  const mapp = TAGNINGAR, fil = (namn: string) => `${mapp}${namn}.json`, full = (rel: string) => path.join(rot, rel);
  const fasta = () => git(mapp.replace(/\/$/, ''));
  /** Tiden en tagning sparas med: klockan, men alltid senare än den version den ersätter, eftersom tiden är versionen. */
  const senare = (forra: string | null) => { const nu = klocka().getTime(), da = forra ? Date.parse(forra) : NaN; return new Date(Number.isFinite(da) && da >= nu ? da + 1 : nu).toISOString(); };
  /** En fils tagning, eller varför den inte går att läsa; null när filen inte finns. */
  const lasFil = async (rel: string): Promise<{tagning: Tagning; fel: null} | {tagning: null; fel: string} | null> => {
    let text: string; try { text = await readFile(full(rel), 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
    try { return lasTagning(JSON.parse(text)); } catch { return {tagning: null, fel: 'den är inte läsbar text'}; }
  };
  const arkiv = {
    /** Allt han kan öppna: de sparade, efter namn, och inspelningarnas, också i Granska. En fil som inte håller står i `trasiga`, med varför. */
    async lista(): Promise<Svar> {
      const namn = (await readdir(full(mapp)).catch(() => [] as string[])).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(n => !namnfel(n)).sort();
      const star = namn.length ? fasta() : new Set<string>(), sparade: unknown[] = [], trasiga: string[] = [];
      for (const n of namn) { const r = await lasFil(fil(n)); if (!r) continue; if (!r.tagning) { trasiga.push(`${n}: ${r.fel}`); continue; }
        sparade.push({namn: n, titel: r.tagning.titel || n, docka: r.tagning.docka, sparad: r.tagning.sparad, fast: star.has(fil(n))}); }
      const filmer = await arkiv.filmer();
      // (formen servern skriver: en sida som är nyare än servern ser det och sparar inte genom den)
      return {kod: 200, data: {version: VERSION, tagningar: sparade, filmer, trasiga}};
    },
    async filmer() {
      const katalog: Katalog | null = await readFile(full('dockan/rorelsekatalog.json'), 'utf8')
        .then(s => JSON.parse(s)).catch(() => null);
      const titlar = new Map((katalog?.rorelser ?? []).flatMap(r => (r.lyfta ?? []).map(f => [f, r.namn] as const)));
      const beskriv = (t: Tagning) => {
        if (t.titel) return t.titel;
        const namn = t.spelas.rorelser.map(f => {
          const ord = rorelsensOrd(f);
          if (ord !== f) return ord[0].toLocaleUpperCase('sv-SE') + ord.slice(1);
          const giv = /^lyft-[a-z0-9]+-p([1-7])c([3-7])-(danilo|frasse)$/.exec(f);
          if (giv) return `Kort ${giv[2]} till plats ${giv[1]} (${giv[3][0].toUpperCase()}${giv[3].slice(1)})`;
          const klipp = f.replace(/^lyft-[a-z0-9]+-/, 'lyft-grund-');
          const rubrik = titlar.get(klipp);
          if (!rubrik) return f.replace(/^lyft-[a-z0-9]+-/, '').replaceAll('-', ' ');
          const plats = /-p([1-7])(?:c([1-7]))?$/.exec(klipp);
          return plats ? `${rubrik} · plats ${plats[1]}${plats[2] ? ', kort ' + plats[2] : ''}` : rubrik;
        });
        return namn.length === 1 ? namn[0] : `Sekvens med ${namn.length} rörelser · ${namn[0]} → ${namn.at(-1)}`;
      };
      // Flera filmer kan använda samma rörelse. Läs den en gång per listning så att nästa öppning ser en ny version.
      const marken = new Map<string, string[]>();
      const aktuell = async (t: Tagning) => {
        if (somKamera(t.kamera.namn) !== 'spel' || !t.marken) return false;
        const kort = t.spelas.bordskort;
        for (const id of new Set(t.spelas.rorelser)) {
          if (!t.marken[id]) return false;
          const nyckel = JSON.stringify([id, kort]);
          if (!marken.has(nyckel)) {
            try {
              const m: Motion = JSON.parse(await readFile(full('dockan/rorelser/' + id + '.json'), 'utf8'));
              marken.set(nyckel, inspelningsmarken(kort === undefined ? m : insamlingForUppstallning(m, kort)));
            } catch { marken.set(nyckel, []); }
          }
          if (!marken.get(nyckel)!.includes(t.marken[id])) return false;
        }
        return true;
      };
      const filmer: {film: string; titel: string; docka: string; kamera: string; gjord: string; aktuell: boolean; justerad: boolean; rorelser: string[]; bordskort?: string[]; prov?: Provfilm['prov']}[] = [];
      const registrera = async (film: string, sida: string, iProv?: Provfilm) => {
        const r = await lasFil(sida);
        if (!r?.tagning) return;
        const t = r.tagning, sparad = Date.parse(t.sparad);
        const tid = Number.isFinite(sparad) ? sparad : (await stat(full(sida)).catch(() => null))?.mtimeMs;
        if (tid == null) return;
        filmer.push({film, titel: iProv?.titel || beskriv(t), docka: t.docka, kamera: t.kamera.namn, gjord: new Date(tid).toISOString(), aktuell: await aktuell(t),
          justerad:t.andringar.length > 0 || (t.fart?.some(f => f !== 1) ?? false), rorelser: t.spelas.rorelser,
          ...(t.spelas.bordskort ? {bordskort: t.spelas.bordskort} : {}), ...(iProv ? {prov: iProv.prov} : {})});
      };
      const inspelningar = (await readdir(full(klipp), {withFileTypes: true}).catch(() => [])).filter(e => e.isFile());
      const klippnamn = new Set(inspelningar.map(e => e.name));
      for (const f of klippnamn) {
        if (!f.endsWith(BREDVID)) continue;
        const film = f.slice(0, -BREDVID.length);
        if (FILM.test(film) && klippnamn.has(film + '.mp4')) await registrera(film, path.join(klipp, f));
      }
      for (const p of await provfilmer(rot, klipp)) await registrera(p.film, path.relative(rot, p.sida), p);
      filmer.sort((a, b) => b.gjord.localeCompare(a.gjord) || a.film.localeCompare(b.film));
      return filmer;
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
      const p = arProvreferens(film) ? (await provfilmer(rot, klipp, film))[0] : undefined;
      const r = await lasFil(p ? path.relative(rot, p.sida) : path.join(klipp, film + BREDVID));
      if (!r) return {kod: 404, text: 'Den filmen har ingen tagning sparad bredvid sig.'};
      if (!r.tagning) return {kod: 500, text: `Filmens tagning går inte att läsa: ${r.fel}.`};
      return {kod: 200, data: {tagning: r.tagning}};
    },
    /**
     * Sparar tagningen under `namn`. `ny`: det ska inte finnas någon med namnet. Annars skrivs bara den över som sidan byggde
     * på: tagningens `sparad` är tiden för den version sidan öppnade (eller fick veta om i ett 409), och ligger en annan där
     * nu, sparad i en annan flik sedan dess, eller ingen alls, svarar servern 409 med versionen som ligger där (null: ingen),
     * så att sidan kan säga det och han välja. Läsningen, jämförelsen och skrivningen är ett steg under låset.
     */
    async spara(namn: string, varde: unknown, ny: boolean): Promise<Svar> {
      const fel = namnfel(namn); if (fel) return {kod: 400, text: fel};
      const r = lasTagning(varde); if (!r.tagning) return {kod: 400, text: `Tagningen håller inte: ${r.fel}.`};
      const skickad = r.tagning, mal = full(fil(namn));
      try {
        return await withLock(rot, LAS, async (): Promise<Svar> => {
          const dar = await lasFil(fil(namn));
          // En som står fast skrivs aldrig över: hans ändring blir en egen tagning bredvid den.
          if (dar && fasta().has(fil(namn))) return {kod: 423, text: 'Den tagningen står fast och skrivs inte över. Spara din under ett annat namn, så ligger den bredvid.'};
          // Versionen som ligger där: när den sparades ('' för en som inte går att läsa), eller null när ingen ligger där.
          const version = dar ? dar.tagning?.sparad ?? '' : null;
          if (ny && version !== null) return {kod: 409, data: {fel: `Det finns redan en tagning som heter ${skickad.titel || namn}.`, sparad: version}};
          if (!ny && version === null) return {kod: 409, data: {fel: 'Tagningen har tagits bort sedan du öppnade den.', sparad: null}};
          if (!ny && version !== skickad.sparad) return {kod: 409, data: {fel: 'Tagningen har sparats igen sedan du öppnade den, i en annan flik eller ett annat fönster.', sparad: version}};
          const tagning: Tagning = {...skickad, namn, titel: skickad.titel || namn, sparad: senare(version)};
          await mkdir(path.dirname(mal), {recursive: true});
          const temp = `${mal}.${randomBytes(5).toString('hex')}.tmp`;
          try { await writeFile(temp, somText(tagning), {flag: 'wx'}); await rename(temp, mal); } finally { await rm(temp, {force: true}); }
          return {kod: 200, data: {tagning, fast: false}};
        });
      } catch (e) { if (e instanceof StoreError) return {kod: 503, text: `Tagningen sparades inte: ${e.message}`}; throw e; }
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
  return arkiv;
}
