import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {byggRundprov, rundval} from '../../dockan/editor/rundprov.ts';
import {kortlageVid, type Spelkortlage} from '../../dockan/editor/kortlage.ts';
import {delaInsamlingen} from '../../dockan/editor/insamlingsklipp.ts';
import {ankaret, kortetISkon, langd, nastaKortet, sekvens, type Card, type Motion} from '../../dockan/editor/rorelse.ts';
import {dockorna, type Samling} from '../../dockan/editor/dockval.ts';
import {LIVE} from '../../standarden/table-live.ts';
import {cross, unit, type Vec3} from '../../standarden/space.ts';

const mapp = path.resolve(import.meta.dirname, '../../dockan/rorelser');
const mm = (x: number) => Math.round(x*1000);
const skokort = kortetISkon(), sko = skokort.c;
const punkt = (v: number[]) => [mm(v[0]), mm(v[2])];
const kortyta = (c: Card) => {
  const yta = [...punkt(c.c), Math.round(Math.atan2(c.l[0], c.l[2])*180/Math.PI), Number(c.n[1]<0)];
  // For a tilted card the top view also needs the projected across and length axes of the moving mesh.
  const n = unit(c.n as Vec3), l = unit(c.l as Vec3);
  if (Math.abs(n[1]) < 0.99999) {
    const across = cross(n,l);
    yta.push(across[0],across[2],l[0],l[2]);
  }
  return yta;
};

export async function provrundan(docka: string, text: string, lage: string) {
  if (!dockorna().includes(docka)) throw Error('Okänd docka.');
  const {antal} = rundval(text, lage);
  const las = async (namn: string) => JSON.parse(await readFile(path.join(mapp,namn+'.json'),'utf8'));
  const [lista, samling] = await Promise.all([readdir(mapp), las('samling-'+docka) as Promise<Samling>]);
  const plan = byggRundprov(text, lage, docka, samling, new Set(lista.map(n => path.basename(n,'.json'))));
  const namn = plan.flatMap(g => g.filer);
  const lasningar = new Map(await Promise.all([...new Set(namn)].map(async n => [n, await las(n) as Motion] as const)));
  const foljd = sekvens(namn.map(n => ({namn:n, rorelse:lasningar.get(n)!})));
  const s = foljd.sekvens!, total = antal.reduce((a,b) => a+b,0);
  const granser = new Map<number, Spelkortlage>();
  const kortlage = (ruta: number) => {
    const sparat = granser.get(ruta);
    if (sparat) return sparat;
    const nytt = kortlageVid(foljd, ruta);
    granser.set(ruta, nytt);
    return nytt;
  };
  let index = 0;
  const delar = plan.map(g => {
    const start = index;
    const steg = g.filer.map(n => {
      const i = index++, m = lasningar.get(n)!, klippt = s.klipp[i] !== null;
      const fran = ankaret(m,'borjan').namn, till = klippt ? ankaret(lasningar.get(namn[i+1])!,'borjan').namn : ankaret(m,'slut').namn;
      // Some older files store the two hand ranges in "egen"; those numbers are not a label.
      const underlag = [m.made?.egen, m.marke?.kalla, m.made?.kalla?.dealer, m.about].find(v => typeof v === 'string' && v.length) ?? '';
      const start = foljd.delar[i].fran, slut = foljd.delar[i].till;
      const handbyte = m.made?.times?.meet;
      const byteTid = Number.isInteger(handbyte) ? (Math.round(start*foljd.fps)+handbyte!)/foljd.fps : null;
      const via = fran === 'A2.3' && till !== 'A2M' && till?.startsWith('A3P') && byteTid !== null && byteTid > start && byteTid < slut
        ? [{ankare:'A2M', tid:byteTid, kortlage:kortlage(Math.round(byteTid*foljd.fps))}] : [];
      return {fil:n, namn:foljd.delar[i].namn, underlag, fran, till, via, start, slut,
        fore:kortlage(Math.round(start*foljd.fps)), efter:kortlage(Math.round(slut*foljd.fps)), mm:i ? s.skarvar[i-1].mm : 0};
    });
    return {namn:g.namn, fran:g.fran, till:g.till, start:foljd.delar[start].fran, slut:foljd.delar[index-1].till, steg};
  });
  const insamling = delar.find(d => d.namn === 'Samla till slasken')!;
  const franRuta = Math.round(insamling.start*foljd.fps)+1, tillRuta = Math.round(insamling.slut*foljd.fps);
  const slutbunt = foljd.frames.at(-1)?.bord?.find(b => b.plats === 'lada');
  const kortplatser = antal.flatMap((n,p) => Array.from({length:n}, (_,i) => (p?'P'+p:'D')+'.C'+(i+1)));
  const upptagna = s.lagda.filter(k => k.tillRuta === franRuta).map(k => k.plats);
  const identiteter = new Set(slutbunt?.kortlagen?.map(k=>k.id));
  const fel: string[] = [];
  if (upptagna.length !== total || kortplatser.some(id => !upptagna.includes(id))) fel.push('Korten före insamlingen avviker från given.');
  if (slutbunt?.antal !== total || identiteter.size !== total || identiteter.has(undefined)) fel.push('Slaskens sista bunt avviker från given.');
  for (let i=franRuta; i<=tillRuta; i++) {
    const ids = (foljd.frames[i].bord ?? []).flatMap(b => b.kortlagen?.map(k=>k.id) ?? []);
    if (ids.length !== total || new Set(ids).size !== total || ids.some(id => !identiteter.has(id))) {
      fel.push('Ett kort saknas eller dubbleras i insamlingsruta '+(i-franRuta+1)+'.'); break;
    }
  }
  // Repeat only an index when a card stays on the felt. A short drop into the
  // box still has all its frames and the link opens the exact frame on screen.
  const ytor: number[][] = [], indexFor = new Map<string,number>();
  const kortindex = (yta:number[]) => {
    const key=yta.join(','), hittat=indexFor.get(key);
    if(hittat !== undefined) return hittat;
    const i=ytor.length; ytor.push(yta); indexFor.set(key,i); return i;
  };
  const rutor = foljd.frames.map((f,i) => {
    const kort = s.lagda.filter(k => k.ruta<=i && (k.tillRuta===undefined || i<k.tillRuta)).map(k => kortyta(k.kort));
    if (nastaKortet(f.card, skokort)) kort.push(kortyta(f.card));
    for (const b of f.bord ?? []) {
      if (b.slag !== 'kortbunt') continue;
      const yaw = b.yaw ?? 0, co = Math.cos(yaw), si = Math.sin(yaw);
      for (const k of b.kortlagen ?? []) kort.push([mm(b.c[0]+co*k.x+si*k.z),mm(b.c[2]-si*k.x+co*k.z),Math.round((yaw+k.yaw)*180/Math.PI),Number(!!k.rygg)]);
    }
    const lada = f.bord?.find(b=>b.plats === 'lada');
    const bunt = f.bord?.find(b=>b.plats === 'hand') ?? lada;
    return {t:i/foljd.fps, hoger:punkt(f.R.p[9]), vanster:punkt(f.L.p[9]), kort:kort.map(kortindex),
      iLadan:lada?.antal ?? 0, bunthojd:bunt ? mm(bunt.c[1]) : null};
  });
  const ord = namn.map(n=>n.slice(('lyft-'+docka+'-').length));
  const insamlingsklipp = fel.length ? [] : delaInsamlingen(foljd.frames, franRuta-1, tillRuta, kortplatser).flatMap(k => {
    const fore = kortlage(k.franRuta), efter = kortlage(k.tillRuta);
    if (!fore.sakert || !efter.sakert) {
      fel.push('Oklart kortläge vid upptaget från '+k.plats+'.');
      return [];
    }
    return [{...k, fore, efter}];
  });
  return {docka, delar, rutor, ytor, kortplatser, insamlingsklipp, fps:foljd.fps, sekunder:langd(foljd), kort:total, iLadan:slutbunt?.antal ?? 0, kontrollrutor:tillRuta-franRuta+1,
    skarvar:s.skarvar.length, hoppMm:Math.max(0,...s.skarvar.map(s=>s.mm)), fel,
    oppna:'/dockan/?'+new URLSearchParams({docka, sekvens:ord.join(','), kamera:'plats1', rundkort:text, rundlage:lage}), sko:punkt(sko),
    platser:LIVE.betMarks.map(punkt), lada:slutbunt ? punkt(slutbunt.c) : null, ladkant:mm(LIVE.box.height)};
}
export type Rundprov = Awaited<ReturnType<typeof provrundan>>;
