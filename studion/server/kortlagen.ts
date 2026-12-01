import {readFile, readdir, stat} from 'node:fs/promises';
import path from 'node:path';
import {dockorna, kortval, type Samling} from '../../dockan/editor/dockval.ts';
import {ordna} from '../../dockan/editor/ordnare.ts';
import {sekvens, type Card, type Motion, type Namngiven} from '../../dockan/editor/rorelse.ts';

export type Kortlage = {id: string; x: number; z: number; vinkel: number; fil: string; kalla: string; ruta: number; fps: number; oppna: string};
export type Kortlagen = {docka: string; lagen: Kortlage[]; saknas: string[]};
type Sparat = {version: string; lage: Kortlage | null};

const platser = Array.from({length: 8}, (_, p) => Array.from({length: 7}, (_, k) => ({
  plats: p, kort: k+1, id: (p ? 'P'+p : 'D')+'.C'+(k+1),
}))).flat();

function givar(docka: string, samling: Samling, finns: Set<string>, p: typeof platser[number]): string[] {
  if (p.plats === 0) {
    const runda = ordna([{slag:'kort', till:'D', kort:p.kort}], {docka, finns, samling});
    const giv = runda.steg.find(s => s.vad === 'kort');
    return giv ? [giv.rorelse] : [];
  }
  const val = kortval(finns, docka, p.plats, p.kort, null, samling);
  return 'rorelser' in val ? val.rorelser : [];
}

function sammaKort(a: Card, b: Card) {
  return (['c','l','n'] as const).every(k => a[k]?.length === 3 && a[k].every((v,i) => v === b[k][i]));
}

function landning(id: string, docka: string, giv: Namngiven[]): Kortlage | null {
  if (giv.some(g => g.rorelse.doll && g.rorelse.doll !== docka)) return null;
  const {namn: fil, rorelse: m} = giv.at(-1)!;
  const s = sekvens(giv), lagd = s.sekvens?.lagda.findLast(k => k.plats === id && k.tillRuta === undefined);
  const tid = s.kort.at(-1)!;
  const fran = tid.ligger - tid.fran;
  if (!lagd || !Number.isInteger(fran) || fran < 0 || fran >= m.frames.length || !Number.isFinite(m.fps) || m.fps <= 0) return null;
  const {c,l,n} = lagd.kort;
  if (![c,l,n].every(v => v?.length === 3 && v.every(Number.isFinite)) ||
      Math.abs(n[1]) < 0.999 || Math.hypot(l[0],l[2]) < 0.999) return null;
  // En sista plan skjutning kan komma efter den första landningen. Länka
  // till den första rutan där kortet redan har sin kvarliggande slutställning.
  let ruta = m.frames.length - 1;
  if (!sammaKort(m.frames[ruta].card, lagd.kort)) return null;
  while (ruta > fran && sammaKort(m.frames[ruta-1].card, lagd.kort)) ruta--;
  // Kortets långsida är (sin(yaw),0,cos(yaw)); kortplanets heading är -yaw.
  // Motsatta riktningar längs samma långsida ger samma rektangel.
  const v = -Math.atan2(l[0], l[2]);
  const vinkel = v > Math.PI/2 ? v-Math.PI : v < -Math.PI/2 ? v+Math.PI : v;
  const namn = m.made?.kalla?.dealer;
  const kalla = m.marke?.kalla || (namn ? namn[0].toUpperCase()+namn.slice(1) : 'Källa saknas');
  const oppna = '/dockan/?'+new URLSearchParams({docka, giv:fil, t:String(ruta/m.fps)});
  return {id, x:c[0], z:c[2], vinkel, fil, kalla, ruta, fps:m.fps, oppna};
}

async function filversion(fil: string) {
  try {
    const s = await stat(fil, {bigint:true});
    return [s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
}

class ByggsOm extends Error {}

/** Cachen behåller bara slutlägen och register. En ändrad giv behöver läsas
 * igen för de kort som använder den. Ett nytt register prövar alla dess val. */
export function skapaKortlagen(mapp: string, lasText = (fil: string) => readFile(fil,'utf8')) {
  const sparat = new Map<string,{version: string; samling: Samling; kort: Map<string,Sparat>}>();
  const pagaende = new Map<string,Promise<Kortlagen>>();
  const fil = (n: string) => path.join(mapp,n+'.json');
  async function las(namn: string, version: string) {
    let text: string;
    try { text = await lasText(fil(namn)); } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') throw new ByggsOm();
      throw e;
    }
    if (await filversion(fil(namn)) !== version) throw new ByggsOm();
    return JSON.parse(text);
  }
  async function bygg(docka: string): Promise<Kortlagen> {
    const reg = 'samling-'+docka, version = await filversion(fil(reg));
    if (!version) return {docka, lagen:[], saknas:platser.map(p=>p.id)};
    let cache = sparat.get(docka);
    if (!cache || cache.version !== version) {
      cache = {version, samling:await las(reg,version), kort:new Map()};
      sparat.set(docka,cache);
    }
    const finns = new Set((await readdir(mapp)).filter(n=>n.endsWith('.json')).map(n=>n.slice(0,-5)));
    const plan = platser.map(p => ({id:p.id, filer:givar(docka,cache.samling,finns,p)}));
    const filer = [...new Set(plan.flatMap(p=>p.filer))];
    const versioner = new Map(await Promise.all(filer.map(async n => [n,await filversion(fil(n))] as const)));
    const lasta = new Map<string,Motion>();
    const svar: Kortlagen = {docka, lagen:[], saknas:[]};
    for (const {id,filer} of plan) {
      const nyckel = JSON.stringify(filer.map(n=>[n,versioner.get(n)]));
      let post = cache.kort.get(id);
      if (!post || post.version !== nyckel) {
        let lage: Kortlage | null = null;
        if (filer.length && filer.every(n=>versioner.get(n))) {
          const delar: Namngiven[] = [];
          for (const n of filer) {
            if (!lasta.has(n)) {
              try { lasta.set(n,await las(n,versioner.get(n)!)); }
              catch (e) { if (e instanceof SyntaxError) break; throw e; }
            }
            delar.push({namn:n,rorelse:lasta.get(n)!});
          }
          // Ett trasigt klipp eller två halvor med oförenliga ankare saknar
          // verifierbar landning utan att påverka bordets övriga givlägen.
          if (delar.length === filer.length) {
            try { lage = landning(id,docka,delar); } catch { lage = null; }
          }
        }
        post = {version:nyckel,lage};
        cache.kort.set(id,post);
      }
      if (post.lage) svar.lagen.push(post.lage);
      else svar.saknas.push(id);
    }
    if (await filversion(fil(reg)) !== version) throw new ByggsOm();
    return svar;
  }
  return async (docka: string) => {
    if (!dockorna().includes(docka)) throw Error('Okänd docka.');
    const aktiv = pagaende.get(docka);
    if (aktiv) return aktiv;
    const jobb = bygg(docka).catch(e => {
      if (e instanceof ByggsOm) return bygg(docka);
      throw e;
    });
    pagaende.set(docka,jobb);
    try { return await jobb; } finally { pagaende.delete(docka); }
  };
}

export const kortlagen = skapaKortlagen(path.resolve(import.meta.dirname,'../../dockan/rorelser'));
