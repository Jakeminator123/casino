// Karta, Schemat (studions sida /studio/karta/?vy=schema, studion/sidor/components/schemat/): rörelseschemat ur
// dockan/rorelsekatalog.json, med det som finns för standardens docka (standarden/standard.ts dockor: grunddockan vid
// livebordet, med rörelserna från båda de riktiga dealrarna). Vägen i studion/server/server.ts:
//   GET /api/schema   ankarena, stadierna och rörelserna; för varje docka bordets kortplatser och det som finns per rörelse och
//                     plats (lyft, eller inspelat i dockans editor) med sidan i Dockan där det öppnas; hur ofta
//                     varje rörelse finns i livefilmen (live-bj/data/segment.json); rundan som en väg med Dockans adress för
//                     hela rundan; och det katalogen säger som inte stämmer med filerna (fel, avvikelser: för agenterna, inte
//                     för sidan).
//   node studion/server/schema-routes.ts   skriver ut felen och avvikelserna.
// Läser varje gång: katalogen, segment.json, dockans rörelser (dockan/rorelser/, bara huvudet före rutorna) och editorns
// klipp med tagningar i inspelningarna och Granska. Kortplatserna är livebordets (standarden/standard.ts).
// Lagrar ingenting och skriver ingenting. De rena reglerna (vilket ankare ett id menar, vilken rörelse ett steg är, orden) står
// i studion/sidor/lib/schemat.ts. Provet: studion/tester/schema-routes.test.ts.
//
// Vilken rörelse en fil är: den katalogen säger. Fältet lyfta på en rörelse eller ett ankare namnger filerna
// (lyft-grund-p4-danilo, en variant per källa); platsen är filens kort (to: P4.C1), annars namnets (p4c1). Katalogens samling
// (fältet samling: samling-grund) säger vilken variant som är förvald för en kortplats: Dockan visar den utan giv i adressen,
// och rundan spelas med förvalen. Ett inspelat klipp är den rörelse det är inspelat av (live-lyft-<lyftet>-…,
// live-sekvens-<delarna>-…).
import {open, readFile, readdir} from 'node:fs/promises';
import type {IncomingMessage, ServerResponse} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PERSONDOCKOR} from '../../dockan/kropp/persondockor.ts';
import {franTill} from '../../dockan/rorelseschema.ts';
import {tagningar} from '../../dockan/editor/tagningar.ts';
import type {Moment} from '../../dockan/editor/dockval.ts';
import {STANDARD} from '../../standarden/standard.ts';
import {
  ankareFor, dockNamn, kortplatsOrd, platsAv, platsOchKort, rorelseFor, rundansVag,
  type Ankare, type Avvikelse, type Docka, type FilmRad, type FilmTal, type Katalog, type Post, type Schema, type Slag,
} from '../sidor/lib/schemat.ts';

const CASINO = path.resolve(import.meta.dirname, '../..');
export const KALLOR = {
  katalog: 'dockan/rorelsekatalog.json',
  segment: 'live-bj/data/segment.json',
  data: 'dockan/rorelser',
  klipp: 'dockan/inspelningar',
} as const;

type Json = Record<string, unknown>;
const lasJson = async <T = Json>(casino: string, rel: string): Promise<T | null> => { try { return JSON.parse(await readFile(path.join(casino, rel), 'utf8')) as T; } catch { return null; } };
const lista = async (casino: string, rel: string): Promise<string[]> => (await readdir(path.join(casino, rel)).catch(() => [] as string[])).sort();
const tal = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
/**
 * En rörelses huvud utan rutorna: fälten före "frames" (doll, to, made), läst ur filens början. En rörelse är hundratals kB
 * rutor, och schemat behöver bara huvudet; går början inte att läsa så läses hela filen. null: filen finns inte.
 */
async function huvud<T = Json>(casino: string, rel: string): Promise<T | null> {
  let fh: Awaited<ReturnType<typeof open>> | null = null;
  try {
    fh = await open(path.join(casino, rel), 'r');
    const buf = Buffer.alloc(65536), {bytesRead} = await fh.read(buf, 0, buf.length, 0);
    const text = buf.subarray(0, bytesRead).toString('utf8'), at = text.search(/,\s*"frames"\s*:/);
    if (at > 0) try { return JSON.parse(`${text.slice(0, at)}}`) as T; } catch { /* läses hel nedan */ }
  } catch { return null; } finally { await fh?.close(); }
  return lasJson<T>(casino, rel);
}

// ── Livefilmen ──────────────────────────────────────────────────────────────
type Statistik = {n?: number; median?: number; p10?: number; p90?: number};
type SegKategori = {antal?: number; sekunder?: Statistik; per_plats?: Record<string, number>; per_kort?: Record<string, number>};
type SegDealer = {dealer?: string; kategorier?: Record<string, SegKategori>} & Record<string, unknown>;
type Segment = {kategorier?: Record<string, {vad?: string}>; dealrar?: Record<string, SegDealer>};

const kvantil = (v: number[], q: number) => { const s = [...v].sort((a, b) => a - b); if (!s.length) return null; const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return Math.round((s[lo] + (s[hi] - s[lo]) * (i - lo)) * 100) / 100; };
const summa = (a: Record<string, number> | null, b: Record<string, number> | undefined) => { if (!b) return a; const out = {...(a ?? {})}; for (const [k, n] of Object.entries(b)) out[k] = (out[k] ?? 0) + n; return out; };

/**
 * Hur ofta ett segment finns i livefilmen per dealer: en kategori (GIV) per hand, med längden; "basta.<fält>" som ett mått över
 * de bästa styckena (bryggornas längd); ett annat fält som är en lista (ersattningar) som antalet gånger, med längden.
 */
export function filmTal(seg: Segment | null, segment: string): FilmTal[] {
  if (!seg?.dealrar) return [];
  return Object.entries(seg.dealrar).flatMap(([nyckel, d]): FilmTal[] => {
    const dealer = d.dealer ?? nyckel, namn = dockNamn(dealer);
    if (seg.kategorier?.[segment]) {
      let perPlats: Record<string, number> | null = null, perKort: Record<string, number> | null = null;
      const rader: FilmRad[] = (['höger', 'vänster'] as const).flatMap(hand => {
        const k = d.kategorier?.[`${segment} ${hand}`];
        if (!k) return [];
        perPlats = summa(perPlats, k.per_plats); perKort = summa(perKort, k.per_kort);
        return [{vad: hand === 'höger' ? 'högern' : 'vänstern', antal: tal(k.antal), median: tal(k.sekunder?.median), p10: tal(k.sekunder?.p10), p90: tal(k.sekunder?.p90)}];
      });
      return [{dealer, namn, rader, perPlats, perKort}];
    }
    const basta = /^basta\.(.+)$/.exec(segment);
    if (basta && Array.isArray(d.basta)) {
      const v = (d.basta as Json[]).map(b => tal(b[basta[1]])).filter((x): x is number => x !== null);
      return [{dealer, namn, rader: [{vad: 'i de bästa styckena', antal: v.length, median: kvantil(v, 0.5), p10: kvantil(v, 0.1), p90: kvantil(v, 0.9)}], perPlats: null, perKort: null}];
    }
    const listan = d[segment];
    if (Array.isArray(listan)) {
      const v = (listan as Json[]).map(e => { const a = tal(e.fran_s), b = tal(e.till_s); return a !== null && b !== null ? b - a : null; }).filter((x): x is number => x !== null);
      return [{dealer, namn, rader: [{vad: 'gånger', antal: listan.length, median: kvantil(v, 0.5), p10: kvantil(v, 0.1), p90: kvantil(v, 0.9)}], perPlats: null, perKort: null}];
    }
    return [];
  });
}

/** Kortplatsen i ett filnamn: p4c1 → P4.C1, d-c2 eller dc2 → D.C2. */
const platsIFil = (namn: string): string | null => {
  const p = /(?:^|-)p(\d+)c(\d+)(?:-|$)/.exec(namn); if (p) return `P${p[1]}.C${p[2]}`;
  const d = /(?:^|-)d-?c(\d+)(?:-|$)/.exec(namn); return d ? `D.C${d[1]}` : null;
};
/**
 * Sidan Dockan för en rörelse: dockan, platsen, och rörelsen när den inte är den Dockan visar för platsen: samlingens förval
 * för platsens första kort (`forval`, samling-grund.json), annars lyft-<docka>-p<n>.
 */
export function dockanFor(docka: string, fil: string, plats: string | null, forval?: Record<string, string> | null): string {
  const q = new URLSearchParams({docka});
  const nr = plats ? platsOchKort(plats)?.plats : null;
  if (nr && /^\d+$/.test(nr)) q.set('plats', nr);
  if (fil !== (forval?.[`p${nr}`] ?? `lyft-${docka}-p${nr}`)) q.set('giv', fil);
  return `/dockan/?${q}`;
}

type Fil = {spelarplats?: string; etikett?: string; namn: string; docka: string; rorelser: string[]; plats: string | null; slag: Slag; text: string};
/** Samlingen så som schemat läser den (lyft-till-docka.ts korSamling): förvalet per kort namn (p4, vantan-1) och per kortplats. */
type Samling = {
  moment?: Moment[]; docka?: string; forval?: Record<string, string>; kortplatser?: Record<string, {forval?: string}>;
  /** Kort 3–7: bara givens andra halva finns (bytet), och spelas efter källans väg till handbytet (spelas, sekvensens korta namn). */
  rader?: Record<string, {bytet?: string; spelas?: string; marke?: string; flyttMm?: number}>;
};

/** Det som finns för varje docka: katalogens filer och editorns klipp av dem; och filerna katalogen inte nämner. */
async function dockornasFiler(casino: string, kat: Katalog, dockor: readonly string[], samlingar: Map<string, Samling | null>): Promise<{poster: Post[]; ankaren: Schema['ankaren']; utanfor: Avvikelse[]; fel: string[]}> {
  const poster: Post[] = [], utanfor: Avvikelse[] = [], fel: string[] = [], ankaren: Schema['ankaren'] = [];
  const data = new Set((await lista(casino, KALLOR.data)).filter(n => n.endsWith('.json')));
  const filer = new Map<string, Fil>();
  type Huvud = {to?: unknown; doll?: unknown; marke?: {kalla?: unknown}};
  const dockaAv = (namn: string, h: Huvud | null) => (typeof h?.doll === 'string' ? h.doll : /^[a-z]+-([a-z]+)-/.exec(namn)?.[1] ?? '');
  const kortAv = (namn: string, h: Huvud | null) => (Array.isArray(h?.to) && typeof h.to[0] === 'string' ? h.to[0] : platsIFil(namn));
  const moment = new Map([...samlingar.values()].flatMap(s => (s?.moment ?? []).map(m => [m.fil, m] as const)));
  const forvalda = new Set([...samlingar.values()].flatMap(s => Object.values(s?.forval ?? {})));
  const namnda = new Set<string>();
  const lyftPerFil = new Map<string, Set<string>>();
  function registrera(namn: string, rorelse: string) {
    namnda.add(namn);
    const rorelser = lyftPerFil.get(namn) ?? new Set<string>();
    rorelser.add(rorelse);
    lyftPerFil.set(namn, rorelser);
  }
  // Grunddockans katalog gäller även på persondockorna. Bara de filer som dockan har går att öppna.
  const text = (plats: string | null, kalla: string | null) => `rörelse${plats ? `, ${kortplatsOrd(plats)}` : ''}${kalla ? ` (${kalla})` : ''}`;
  for (const docka of dockor) {
    const samling = samlingar.get(docka);
    if (samling) namnda.add(`samling-${docka}`);
    const egenFil = (fil: string) => fil.replace(/(^|-)grund(?=-|$)/, `$1${docka}`);
    for (const r of kat.rorelser) for (const grund of r.lyfta ?? []) {
      const namn = egenFil(grund);
      if (data.has(`${namn}.json`)) registrera(namn, r.id);
      else if (docka === 'grund') fel.push(`${r.namn} nämner ${namn}, som inte finns bland dockans rörelser.`);
    }
    for (const m of samling?.moment ?? []) {
      if (data.has(`${m.fil}.json`)) registrera(m.fil, m.id);
      else fel.push(`${m.id} i samling-${docka} nämner en rörelse som saknas: ${m.fil}.`);
    }
    for (const a of kat.ankare) for (const grund of a.lyfta ?? []) {
      const namn = egenFil(grund);
      if (!data.has(`${namn}.json`)) { if (docka === 'grund') fel.push(`Ankaret ${a.namn} nämner ${namn}, som inte finns bland dockans rörelser.`); continue; }
      namnda.add(namn); ankaren.push({docka, ankare: a.id, fil: `${KALLOR.data}/${namn}.json`});
    }
  }
  const namnLista = [...lyftPerFil.keys()];
  // Läs färska filhuvuden med begränsat antal öppna filer. Kartans ordning är katalogens.
  for (let i = 0; i < namnLista.length; i += 16) {
    const grupp = namnLista.slice(i, i + 16);
    const huvuden = await Promise.all(grupp.map(namn => huvud<Huvud>(casino, `${KALLOR.data}/${namn}.json`)));
    grupp.forEach((namn, j) => {
      const h = huvuden[j], docka = dockaAv(namn, h);
      if (!dockor.includes(docka)) return;
      const m = moment.get(namn), plats = m?.plats && platsOchKort(m.plats) ? m.plats : kortAv(namn, h);
      const spelarplats = m?.plats && /^P[1-7]$/.test(m.plats) ? m.plats : undefined;
      const kalla = typeof h?.marke?.kalla === 'string' ? h.marke.kalla : null;
      const etikett = m ? [spelarplats ? `plats ${spelarplats.slice(1)}` : plats ? kortplatsOrd(plats) : `${m.fran} → ${m.till}`, m.kalla].filter(Boolean).join(' · ') : undefined;
      filer.set(namn, {namn, docka, rorelser: [...lyftPerFil.get(namn)!], plats, slag:'lyft', spelarplats, etikett,
        text: text(plats, kalla ? `${kalla}${forvalda.has(namn) ? ', förvald' : ''}` : null)});
    });
  }
  for (const f of filer.values()) for (const r of f.rorelser) poster.push({docka: f.docka, rorelse: r, slag: f.slag, plats: f.plats, spelarplats: f.spelarplats, etikett: f.etikett, text: f.text, fil: `${KALLOR.data}/${f.namn}.json`, oppna: dockanFor(f.docka, f.namn, f.plats, samlingar.get(f.docka)?.forval), oppnaOrd: 'Öppna i Dockan'});
  if (kat.samling && !data.has(`${kat.samling}.json`)) fel.push(`Katalogens samling ${kat.samling} finns inte bland dockans rörelser.`);
  for (const n of data) if (!namnda.has(n.replace(/\.json$/, ''))) utanfor.push({slag: 'fil-utanfor', fil: `${KALLOR.data}/${n}`, text: 'En fil som katalogen inte nämner.'});

  // Tagningen anger den konkreta rörelsen även när filmen har fått ett eget namn i editorn eller Granska.
  const inspelningar = await tagningar(casino, {klipp: KALLOR.klipp}).filmer();
  const enRorelse = inspelningar.filter(i => i.aktuell && !i.justerad && i.rorelser.length === 1);
  const taggade = new Set(enRorelse.filter(i => !i.prov).map(i => i.film + '.mp4'));
  const visade = new Set<string>();
  for (const i of enRorelse) {
    const f = filer.get(i.rorelser[0]!);
    if (!f || f.docka !== i.docka) continue;
    const variant = JSON.stringify([f.namn, i.bordskort ?? []]);
    if (visade.has(variant)) continue;
    visade.add(variant); // Listan börjar med den nyaste tagningen för samma rörelse och bordskort.
    const fil = i.prov ? `domen/prov/${i.prov.id}/${i.prov.fil}` : `${KALLOR.klipp}/${i.film}.mp4`;
    for (const r of f.rorelser) poster.push({docka:f.docka, rorelse:r, slag:'klipp', inspelning:{rorelse:f.namn, bordskort:i.bordskort}, plats:f.plats, spelarplats:f.spelarplats,
      etikett:f.etikett, text:i.titel, fil, oppna:null, oppnaOrd:null});
  }
  // Äldre klipp och sekvenser räknas även genom editorns förvalda filnamn.
  const lyften = [...filer.values()].filter(f => f.namn.startsWith('lyft-')).sort((a, b) => b.namn.length - a.namn.length);
  const klippAv = new Map<string, string[]>();
  const av = (f: Fil, k: string) => klippAv.set(f.namn, [...(klippAv.get(f.namn) ?? []), k]);
  for (const k of (await lista(casino, KALLOR.klipp)).filter(n => n.endsWith('.mp4') && !taggade.has(n))) {
    const bas = k.replace(/\.mp4$/, '');
    if (bas.startsWith('live-lyft-')) { const f = lyften.find(l => `lyft-${bas.slice('live-lyft-'.length)}`.startsWith(`${l.namn}-`)); if (f) av(f, k); }
    else if (bas.startsWith('live-sekvens-')) {
      const docka = bas.replace(/(?:-(?:nyckel|liv))+$/, '').split('-').at(-1) ?? '';
      for (const f of lyften.filter(l => l.docka === docka)) if (bas.includes(`-${f.namn.slice(`lyft-${docka}-`.length)}-`)) av(f, k);
    }
  }
  for (const [namn, ks] of klippAv) { const f = filer.get(namn)!; for (const r of f.rorelser) poster.push({docka: f.docka, rorelse: r, slag: 'klipp', plats: f.plats, spelarplats: f.spelarplats, text: `${ks.length} klipp`, fil: `${KALLOR.klipp}/${ks[0]}`, oppna: dockanFor(f.docka, f.namn, f.plats, samlingar.get(f.docka)?.forval), oppnaOrd: 'Öppna i Dockan'}); }

  return {poster, ankaren, utanfor, fel};
}

// ── Schemat ─────────────────────────────────────────────────────────────────
/** Schemat som studion ritar det, läst nu ur katalogen och filerna under casino (förval: repots rot). */
export async function schema(casino = CASINO): Promise<Schema> {
  const kat = await lasJson<Katalog>(casino, KALLOR.katalog);
  if (!kat) throw Error('Rörelseschemat kunde inte läsas.');
  // (var en rörelse börjar och slutar står bara i dess skrivna form; sidorna får det uträknat, dockan/rorelseschema.ts)
  kat.rorelser = kat.rorelser.map(r => ({...r, ...(franTill((r as {skrivs?: unknown}).skrivs) ?? {fran: '?', till: '?'})}));
  const seg = await lasJson<Segment>(casino, KALLOR.segment);
  const fel: string[] = [];

  // Ankarena: katalogens, och de en rörelse eller ett stadium nämner som inget ankare är.
  const ankare: Ankare[] = kat.ankare.map(a => ({...a}));
  const okant = (id: string, vem: string) => { if (ankareFor(id, ankare)) return; fel.push(`${vem} nämner ${id}, som inget ankare är.`); ankare.push({id, namn: id, status: 'saknas', okand: true}); };
  for (const r of kat.rorelser) { okant(r.fran, `${r.namn} (${r.id})`); okant(r.till, `${r.namn} (${r.id})`); }
  for (const s of kat.stadier) okant(s.hem, `Stadiet ${s.namn} (${s.id})`);
  for (const r of kat.rorelser) if (!kat.stadier.some(s => s.id === r.stadium)) fel.push(`${r.namn} (${r.id}) hör till stadiet ${r.stadium}, som inte finns.`);
  const rorelser = kat.rorelser.map(r => ({...r, franAnkare: ankareFor(r.fran, ankare), tillAnkare: ankareFor(r.till, ankare), kategori: (r.segment && seg?.kategorier?.[r.segment]?.vad) || null}));

  // Dockorna: de vid standardens bord, med bordets kortplatser (källan: standarden/standard.ts), och katalogens samling.
  const platser: Docka['platser'] = STANDARD.kortplatser().flatMap(p => { const pk = platsOchKort(p.id); return pk ? [{id: p.id, ...pk, x: p.at[0], z: p.at[2], vinkel: p.heading}] : []; });
  const samlingar = new Map<string, Samling | null>();
  for (const id of [...STANDARD.dockor, ...Object.keys(PERSONDOCKOR)]) {
    const namn = id === 'grund' ? kat.samling : `samling-${id}`;
    const samling = namn ? await lasJson<Samling>(casino, `${KALLOR.data}/${namn}.json`) : null;
    if (id === 'grund' || samling?.docka === id) samlingar.set(id, samling);
  }
  const dockor: Docka[] = [...samlingar.keys()].map(id => ({id, namn: dockNamn(id), bord: STANDARD.namn, platser}));
  const {poster, ankaren, utanfor, fel: filfel} = await dockornasFiler(casino, kat, dockor.map(d => d.id), samlingar);
  fel.push(...filfel);
  // Kort 3–7 för samlingens docka: bara givens andra halva finns, och den spelas efter källans väg från skon till handbytet.
  // En rad står bara med när halvans fil finns bland dockans rörelser.
  for (const d of dockor) {
    const samling = samlingar.get(d.id);
    const rader = Object.entries(samling?.rader ?? {}).flatMap(([plats, r]) =>
      r.spelas && r.bytet && poster.some(p => p.docka === d.id && p.fil === `${KALLOR.data}/${r.bytet}.json`)
        ? [[plats, {oppna: `/dockan/?${new URLSearchParams({docka: d.id, sekvens: r.spelas})}`, marke: r.marke ?? '', flyttMm: typeof r.flyttMm === 'number' ? r.flyttMm : null}] as const] : []);
    if (rader.length) d.rader = Object.fromEntries(rader);
  }

  // Livefilmens tal för varje rörelses segment.
  const segment = new Set(kat.rorelser.flatMap(x => (x.segment ? [x.segment] : [])));
  const filmen = Object.fromEntries([...segment].map(s => [s, filmTal(seg, s)]));

  // Rundan som en väg ur katalogens ord, och för varje docka Dockans adress som spelar hela rundan (?sekvens= med dockans lyft,
  // samlingens förval där en kortplats har en variant per källa).
  const vag = rundansVag(kat.begrepp?.schemat);
  let runda: Schema['runda'] = null;
  if (vag.length > 1) {
    const steg = vag.slice(1).map((b, i) => ({a: vag[i], b, r: rorelseFor(vag[i], b, kat.rorelser)}));
    for (const s of steg) if (!s.r) fel.push(`Rundan: ingen rörelse går från ${s.a} till ${s.b}.`);
    const sekvens = Object.fromEntries(dockor.map(d => {
      const forvalVid = (plats: string | null) => (plats ? samlingar.get(d.id)?.kortplatser?.[plats]?.forval : undefined);
      const delar: string[] = [];
      for (const s of steg) {
        const plats = platsAv(s.b) ?? platsAv(s.a);
        const passar = poster.filter(x => x.docka === d.id && x.slag === 'lyft' && x.rorelse === s.r?.id && (!plats || x.plats === plats));
        const p = passar.find(x => x.fil && path.basename(x.fil, '.json') === forvalVid(plats)) ?? passar[0];
        const namn = p?.fil ? path.basename(p.fil, '.json') : null;
        if (!namn?.startsWith(`lyft-${d.id}-`)) return [d.id, null];
        const del = namn.slice(`lyft-${d.id}-`.length);
        if (delar.at(-1) !== del) delar.push(del);
      }
      return [d.id, `/dockan/?${new URLSearchParams({docka: d.id, sekvens: delar.join(',')})}`];
    }));
    runda = {text: vag.join(' - '), steg: vag.map(kod => ({kod, ankare: ankareFor(kod, ankare)})), rorelser: steg.map(s => s.r?.id ?? null), sekvens};
  }

  // Det katalogen säger som inte stämmer med filerna.
  const avvikelser: Avvikelse[] = [];
  for (const r of kat.rorelser) {
    const ps = poster.filter(p => p.rorelse === r.id);
    if (r.status === 'finns' && !ps.length) avvikelser.push({slag: 'finns-utan-filer', rorelse: r.id, text: `${r.namn} (${r.id}) står som finns, men ingen docka har den.`});
    if ((r.status === 'saknas' || r.status === 'förslag') && ps.length) {
      const vem = [...new Set(ps.map(p => p.docka))].map(d => `${dockNamn(d)} (${[...new Set(ps.filter(p => p.docka === d).map(p => p.slag))].join(', ')})`);
      avvikelser.push({slag: 'filer-men-saknas', rorelse: r.id, text: `${r.namn} (${r.id}) står som ${r.status}, men finns för ${vem.join(', ')}.`});
    }
  }
  avvikelser.push(...utanfor);

  return {
    gjord: new Date().toISOString(), begrepp: kat.begrepp ?? {}, ankare, lagen: kat.lagen ?? [],
    stadier: kat.stadier.map(s => ({...s, rorelser: kat.rorelser.filter(r => r.stadium === s.id).map(r => r.id)})),
    rorelser, dockor, poster, ankaren, filmen, runda, fel, avvikelser,
  };
}

const json = (res: ServerResponse, status: number, body: unknown) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}).end(JSON.stringify(body)); };

/** Schemats väg; true när adressen var den. */
export async function handleSchema(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
  if (url.pathname !== '/api/schema') return false;
  if (req.method !== 'GET') { res.writeHead(405).end(); return true; }
  try { json(res, 200, await schema()); } catch (error) { json(res, 500, {error: (error as Error).message}); }
  return true;
}

// node studion/server/schema-routes.ts: felen och det katalogen säger som inte stämmer med filerna, för agenterna.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await schema();
  console.log(s.fel.length ? `Fel (${s.fel.length}):\n${s.fel.map(f => `  ${f}`).join('\n')}` : 'Inga fel.');
  const said = s.avvikelser.filter(a => a.slag !== 'fil-utanfor'), files = s.avvikelser.filter(a => a.slag === 'fil-utanfor');
  if (said.length) console.log(`Katalogen mot filerna (${said.length}):\n${said.map(a => `  ${a.text}`).join('\n')}`);
  if (files.length) console.log(`Filer i ${KALLOR.data} som katalogen inte nämner (${files.length}):\n${files.map(a => `  ${path.basename(a.fil!)}`).join('\n')}`);
}
