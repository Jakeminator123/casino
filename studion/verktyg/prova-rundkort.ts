// node studion/verktyg/prova-rundkort.ts [docka]
// Spela varje kortantal 2–7 hos dealern, plats 1 och plats 5, plus hela bordet.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {provrundan, type Rundprov} from '../server/rundprov.ts';
import {filmstycken} from '../../personen/rundfilm.ts';
import {ankaret, type Motion} from '../../dockan/editor/rorelse.ts';

const rot = path.resolve(import.meta.dirname, '../..');
const docka = process.argv[2] ?? 'viktor';
const varianter: string[] = [];
for (let d=2; d<=7; d++) for (let p1=2; p1<=7; p1++) for (let p5=2; p5<=7; p5++) {
  varianter.push(`${d}${p1}000${p5}00`);
}
const katalog: {rorelser: {id:string; lyfta?:string[]}[]} = JSON.parse(await readFile(path.join(rot,'dockan/rorelsekatalog.json'),'utf8'));
const filer = new Set<string>(), filpar = new Set<string>();
const speladeAndar = new Set<string>(), ankarpar = new Set<string>(), ankare = new Set<string>();
const borjan = new Set<string>(), mellan = new Set<string>(), slut = new Set<string>(), slutantal = new Set<number>();
const slutbuntensOvansida = new Set<string>();
const kroppensStart = new Map<string,string>();
const delningar = new Map<number,number>();
const insamlingsbanor = new Set<string>();
let antalFilmstycken = 0, antalFilskarvar = 0, rutor = 0, storst = 0;
const fel: string[] = [];
const exempel: {kort:string; insamlingsrutor:number; iLadan:number}[] = [];

// Kartans tal visar kortens centrum i mm, deras vridning på filten och vilken sida som syns. Valören ingår inte.
function normalKortyta([x,z,vinkel,rygg]: number[]) {
  return [x,z,((vinkel % 360)+360) % 360,rygg];
}
function kortlage(r: Rundprov, ruta: number, pose: string) {
  const bild = r.rutor[ruta];
  const ytor = bild.kort.map(i => normalKortyta(r.ytor[i]));
  return JSON.stringify([pose, bild.iLadan, ytor]);
}

async function raknaRorelser(r: Rundprov) {
  const ord = new URL(r.oppna,'http://localhost').searchParams.get('sekvens')!.split(',');
  const steg = r.delar.flatMap(d => d.steg);
  if (ord.length !== steg.length) throw Error('Editorns sekvens och de spelade stegen har olika längd.');
  for (const namn of new Set(ord)) {
    if (kroppensStart.has(namn)) continue;
    const motion: Motion = JSON.parse(await readFile(path.join(rot,'dockan/rorelser',`lyft-${docka}-${namn}.json`),'utf8'));
    const {namn:pose, kalla} = ankaret(motion,'borjan');
    if (!pose) throw Error('Saknar startankare för '+namn);
    kroppensStart.set(namn, kalla ? `${pose}/${kalla}` : pose);
  }
  for (const [i,s] of steg.entries()) {
    const namn = ord[i], fran = kroppensStart.get(namn)!;
    const till = i+1 < steg.length ? kroppensStart.get(ord[i+1])! : s.till;
    if (!till || fran.split('/')[0] !== s.fran || till.split('/')[0] !== s.till) throw Error('Avvikande kroppsskarv vid '+namn);
    filer.add(namn);
    ankare.add(fran);
    ankare.add(till);
    ankarpar.add(`${fran}→${till}`);
    speladeAndar.add(`${namn}:${fran}→${till}`);
    if (i) filpar.add(`${ord[i-1]}→${namn}`);
  }
  const insamling = r.delar.find(d => d.namn === 'Samla till slasken')!;
  const bildrutor = r.rutor.slice(Math.round(insamling.start*r.fps), Math.round(insamling.slut*r.fps)+1);
  const handbana = bildrutor.map(f => [f.hoger, f.vanster]);
  insamlingsbanor.add(createHash('sha256').update(JSON.stringify(handbana)).digest('hex'));
  antalFilskarvar += steg.length-1;
  const stycken = filmstycken(r);
  antalFilmstycken += stycken.length;
  delningar.set(stycken.length, (delningar.get(stycken.length) ?? 0)+1);
  borjan.add(kortlage(r,0,stycken[0].franAnkare));
  for (const s of stycken.slice(1)) mellan.add(kortlage(r,s.fran,s.franAnkare));
  const sista = stycken.at(-1)!;
  slut.add(kortlage(r,sista.till,sista.tillAnkare));
  slutantal.add(r.iLadan);
  const ovantill = r.ytor[r.rutor[sista.till].kort.at(-1)!];
  slutbuntensOvansida.add(JSON.stringify([r.iLadan,...normalKortyta(ovantill)]));
}

for (const kort of [...varianter, '77777777']) {
  const r = await provrundan(docka,kort,'vanlig');
  rutor += r.kontrollrutor;
  storst = Math.max(storst,r.hoppMm);
  if (r.fel.length || r.iLadan !== r.kort) fel.push(`${kort}: ${r.iLadan}/${r.kort} i lådan. ${r.fel.join(' ')}`);
  if (kort === varianter[0] || kort === '77777777') exempel.push({kort,insamlingsrutor:r.kontrollrutor,iLadan:r.iLadan});
  if (kort !== '77777777') await raknaRorelser(r);
}
const grupper = katalog.rorelser.map(g => ({
  id:g.id, filer:[...filer].filter(n => g.lyfta?.includes('lyft-grund-'+n)),
})).filter(g => g.filer.length);
const klassade = new Set(grupper.flatMap(g => g.filer));
if (klassade.size !== filer.size) throw Error('Oregistrerade rörelser: '+[...filer].filter(f => !klassade.has(f)).join(', '));
console.log(JSON.stringify({docka,varianter:varianter.length+1,insamlingsrutor:rutor,storstaSkarvMm:storst,fel,exempel,
  treHander:{fall:varianter.length, filer:filer.size, familjer:grupper.length, olikaHandbanorInsamling:insamlingsbanor.size, perFamilj:Object.fromEntries(grupper.map(g => [g.id,g.filer.length])),
    speladeFilintervall:speladeAndar.size, kroppensAnkare:[...ankare].sort(), olikaAnkarvagar:ankarpar.size, olikaFilpar:filpar.size, filskarvar:antalFilskarvar,
    filmstyckenPerRunda:Object.fromEntries([...delningar].sort(([a],[b]) => a-b)), antalFilmstycken,
    olikaFilmankareMedKort:{forsta:borjan.size,inre:mellan.size,sista:slut.size,sistaBuntensOvansidaOchAntal:slutbuntensOvansida.size}, slutantalILadan:[...slutantal].sort((a,b) => a-b)}}));
if (fel.length) process.exitCode = 1;
