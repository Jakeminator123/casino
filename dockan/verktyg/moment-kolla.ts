// Kontrollen av schemats moment. Filmfönster, handbanor och byggda kontakter har olika underlag.
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {CARD, cross, dot, length, sub, type Vec3} from '../../standarden/space.ts';
import {LIVE} from '../../standarden/table-live.ts';
import {dollNamed} from '../kropp/doll.ts';
import {dynansKontakt} from '../kropp/kortkontakt.ts';
import {fonster} from './lyft/fler.ts';
import {kortPaPlats} from './lyft/kortet.ts';
import {CASINO, sha, type Frame, type Lyft} from './lyft/smasaker.ts';

type Post = {fil: string; id: string; fran: string; till: string; plats?: string; kalla?: string};
export type Samling = {moment?: Post[]; ankare?: Record<string, string | Record<string, string>>};
type Bord = {slag: 'marker' | 'kortbunt'; c: Vec3; antal: number; plats?: string; yaw?: number};
type Bana = {fil: string; kalla: string; franSekund: number; tillSekund: number; id?: string};
export type MomentMotion = {
  frames: (Frame & {bord?: Bord[]})[]; frameCount: number; fps: number; doll: string; hip: Vec3;
  ankare: {borjan: string; slut: string}; leavesShoe?: number; rests?: number; to?: string[];
  made: {moment?: {id: string; plats?: string}; from?: string; to?: string; lift?: string; liftFrom?: number;
    sources?: Record<string, string>; egen?: string; handbana?: Bana; kontakt?: {hand: 'R' | 'L'; topp: number; mot: number};
    kalla?: {dealer?: string; slag?: string; lyft?: string; filmensSekunder?: number[]}};
};
type Fynd = {vad: string; rutor: number; varst: string; vid: number};
type Anmal = (vad: string, by: number, text: string, t: number) => void;
type Kroppskontroll = (ank: Frame, hip: Vec3, doll: ReturnType<typeof dollNamed>, not: Anmal) => (ruta: Frame, t: number) => void;
const avstand = (a: Vec3, b: Vec3) => length(sub(a, b));
const mm = (d: number) => Math.round(d * 10000) / 10 + ' mm';
const vec = (p: unknown): p is Vec3 => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const sidor = ['R', 'L'] as const;
const leder = (x: Frame) => [x.h, x.g, ...sidor.flatMap(s => [x[s].s, x[s].e, x[s].w, ...x[s].p])];
const las = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
const kortAvstand = (r: Frame, vanstern: boolean) => {
  const {c, l, n} = r.card, bredd = cross(n, l);
  return Math.min(...(vanstern ? ['L'] as const : sidor).flatMap(s => r[s].p.slice(1).map(p => {
    const d = sub(p, c);
    return Math.hypot(Math.max(0, Math.abs(dot(d, l)) - CARD.height / 2),
      Math.max(0, Math.abs(dot(d, bredd)) - CARD.width / 2), Math.max(0, Math.abs(dot(d, n)) - CARD.thickness / 2));
  })));
};

export function kollaMoment(fil: string, m: MomentMotion, samling: Samling, post: Post | undefined, kroppskontroll: Kroppskontroll) {
  const id = m.made.moment?.id || post?.id || '', plats = m.made.moment?.plats || post?.plats || m.to?.[0];
  const d = path.dirname(fil), antal = m.frames.length, kalla = m.made.kalla, dealer = kalla?.dealer || post?.kalla;
  const fynd = new Map<string, Fynd & {mest: number; senast: number}>();
  const not: Anmal = (vad, by, text, t) => {
    const f = fynd.get(vad) || {vad, mest: -Infinity, rutor: 0, varst: '', vid: t, senast: -1};
    if (f.senast !== t) { f.rutor++; f.senast = t; }
    if (by > f.mest) { f.mest = by; f.varst = text; f.vid = t; }
    fynd.set(vad, f);
  };
  let underlag = 'byggd rörelse', handledMotFonstretMm: number | null = null;
  try {
    if (!id || (post && (post.id !== id || post.fran !== m.ankare.borjan || post.till !== m.ankare.slut))) throw Error('Rörelsens id eller ankare avviker från samlingen.');
    if (antal < 2 || antal !== m.frameCount || !Number.isFinite(m.fps) || m.fps <= 0 || !vec(m.hip)) throw Error('Ogiltigt antal rutor, tempo eller höftmått.');
    for (const [t, r] of m.frames.entries()) {
      if (!sidor.every(s => r[s]?.p?.length === 21) || !leder(r).every(vec) || ![r.card.c, r.card.l, r.card.n].every(vec)) throw Error('Ogiltiga led- eller kortpunkter i ruta ' + t);
      if (Math.abs(length(r.card.l) - 1) > 0.002 || Math.abs(length(r.card.n) - 1) > 0.002 || Math.abs(dot(r.card.l, r.card.n)) > 0.002) not('kortets axlar är ogiltiga', 1, 'längd eller vinkel', t);
    }
    const ank = (namn: string, explicit?: string) => {
      const byKalla = samling.ankare?.[namn], ref = explicit || (typeof byKalla === 'string' ? byKalla : byKalla?.[dealer ?? '']);
      if (!ref) throw Error('Ankarfil saknas för ' + namn);
      const [f, idx] = ref.split('#'), file = path.join(d, path.basename(f, '.json') + '.json'), a = las(file);
      if (a.doll !== m.doll) throw Error('Ankaret tillhör annan docka: ' + ref);
      const frame = idx === undefined ? a.frame : a.frames?.[Number(idx)];
      if (!frame) throw Error('Ankarets ruta saknas: ' + ref);
      return {frame: frame as Frame, hip: a.hip as Vec3};
    };
    const start = ank(m.ankare.borjan, m.made.from), slut = ank(m.ankare.slut, m.made.to);
    for (const [t, a] of [[0, start], [antal - 1, slut]] as const) {
      const ref = leder(a.frame), diff = Math.max(avstand(m.hip, a.hip), ...leder(m.frames[t]).map((v, k) => avstand(v, ref[k])));
      if (diff > 0.0005) not('skarven avviker från ankaret', diff, mm(diff), t);
    }
    const doll = dollNamed(m.doll);
    const kropp = kroppskontroll(start.frame, m.hip, doll, not);
    m.frames.forEach(kropp);

    const lokalt = path.resolve(d, '../..');
    const lift = m.made.lift || kalla?.lyft;
    const sok = (p: string) => existsSync(path.join(lokalt, p)) ? path.join(lokalt, p) : path.join(CASINO, p);
    for (const [filnamn, fingeravtryck] of Object.entries(m.made.sources ?? {})) {
      if (sha(sok(filnamn)) !== fingeravtryck) throw Error('Det uppmätta underlaget har ändrats efter bygget: ' + filnamn);
    }
    const handfil = m.made.handbana?.fil || (lift?.endsWith('/handbanor.json') ? lift : undefined);
    if (handfil) {
      const key = m.made.handbana?.id ?? (id === 'GIV-EGET' && plats === 'D.C2' ? 'GIV-DOLT' : id);
      const h = las(sok(handfil))[key];
      const fran = m.made.handbana?.franSekund ?? kalla?.filmensSekunder?.[0], till = m.made.handbana?.tillSekund ?? kalla?.filmensSekunder?.[1];
      if (!h || h.kalla !== (m.made.handbana?.kalla ?? dealer) || h.franSekund !== fran || h.tillSekund !== till ||
          !Array.isArray(h.punkter) || h.punkter.length < 2 || !h.punkter.every((p: {R: Vec3; L: Vec3; t: number}, i: number) => vec(p.R) && vec(p.L) && Number.isFinite(p.t) && (!i || h.punkter[i - 1].t < p.t)))
        throw Error('Handbanans källa, tidsfönster eller handledspunkter stämmer inte för ' + key);
      underlag = 'uppmätt handledsbana för takten, byggda grepp och föremål · ' + h.kalla + ' ' + fran + '–' + till + ' s';
      if (h.kroppslyft && m.made.sources?.[h.kroppslyft] && m.made.sources['live-bj/data/kortkontakt.json'])
        underlag = 'uppmätt kropp, synliga fingrar och kortspår, rekonstruerad skymd kontakt · ' + h.kalla + ' ' + fran + '–' + till + ' s';
    } else if (lift) {
      const src = sok(lift), raw = las(src) as Lyft;
      const window = kalla?.filmensSekunder, [a, b] = raw.film_seconds ?? [];
      if (raw.dealer !== dealer || raw.frameCount !== raw.frames?.length || raw.frames.length < 2 || !Number.isFinite(a) || !Number.isFinite(b) ||
          window && (window.length !== 2 || window[0] < a - 0.002 || window[1] > b + 0.002 || window[0] >= window[1])) throw Error('Lyftets källa eller tidsfönster stämmer inte.');
      underlag = (kalla?.slag || 'byggd rörelse med angivet lyft') + ' · ' + dealer + ' ' + (window || [a, b]).join('–') + ' s';
      if (m.made.lift && id !== 'GIV-EGET' && (m.made.liftFrom ?? 0) === 0) {
        if (raw.frames.length !== antal || raw.fps !== m.fps) throw Error('Filmfönstrets rutor eller tempo avviker från dockans.');
        const reference = fonster(doll, raw, start, slut);
        let max = 0;
        reference.forEach((r, t) => {
          const delta = Math.max(...sidor.map(s => avstand(r[s].w, m.frames[t][s].w)));
          max = Math.max(max, delta);
          if (delta > 0.001) not('handled avviker från det ankarpassade filmfönstret', delta, mm(delta), t);
        });
        handledMotFonstretMm = Math.round(max * 10000) / 10;
      }
    } else if (!m.made.egen && !kalla?.slag) throw Error('Rörelsens underlag saknas.');
    else if (/uppmätt/i.test(kalla?.slag || '')) throw Error('Rörelsen anger mätning men saknar referens.');
    else if (kalla?.slag) underlag = kalla.slag;

    if (id === 'GIV-EGET' || id === 'RATTA' || id === 'VAND-EGET' || (m.rests === 0 && plats)) {
      if (!plats || !LIVE.cards[plats]) throw Error('Kortplatsen saknas.');
      const R = m.frames, target = kortPaPlats(plats), startkort = R[0].card;
      const rests = m.rests ?? antal - 1;
      if (!Number.isInteger(rests) || rests < 0 || rests >= antal) throw Error('Ogiltig landningsruta.');
      if (id === 'GIV-EGET' && (!Number.isInteger(m.leavesShoe) || m.leavesShoe! < 0 || m.leavesShoe! >= rests || avstand(startkort.c, start.frame.card.c) > 0.0005)) throw Error('Givens uttag ur skon saknas eller ligger i fel ruta.');
      const landning = R[rests].card;
      let mal = id === 'RATTA' ? slut.frame.card : target;
      if (id === 'VAND-EGET' && m.made.sources?.['live-bj/data/kortkontakt.json']) {
        const spar = las(sok('live-bj/data/kortkontakt.json'))['VAND-EGET'];
        const h = m.made.handbana!;
        const punkter: {t: number; mFilt: [number, number]}[] = spar.ankarpunkter.filter((p: {mFilt?: number[]; t: number}) =>
          p.mFilt?.length === 2 && p.t <= spar.fas.slapper);
        const [x0, z0] = punkter[0].mFilt;
        const punkt = ([x, z]: [number, number]): Vec3 => [target.c[0] + x - x0, target.c[1], target.c[2] - z + z0];
        const mattaSlutet = punkt(punkter.at(-1)!.mFilt);
        mal = {...target, c: mattaSlutet};
        const startfel = avstand(startkort.c, target.c);
        if (startfel > 0.001) not('det dolda kortet byter läge före vändningen', startfel, mm(startfel), 0);
        for (const p of punkter) {
          const i = Math.round((p.t - h.franSekund) * m.fps), c = R[i]?.card;
          if (!c || Math.abs(c.n[1]) < 0.99) continue;
          const pos = punkt(p.mFilt), fel = Math.hypot(c.c[0] - pos[0], c.c[2] - pos[2]);
          if (fel > 0.003) not('kortet avviker från sitt uppmätta läge på filten', fel, mm(fel), i);
        }
      }
      const dist = Math.hypot(landning.c[0] - mal.c[0], landning.c[2] - mal.c[2]);
      const dolt = id === 'GIV-EGET' && plats === 'D.C2';
      if (dist > 0.003 || Math.abs(landning.c[1] - mal.c[1]) > 0.003 || (dolt ? -1 : 1) * landning.n[1] < 0.999 || Math.abs(dot(landning.l, mal.l)) < Math.cos(Math.PI / 90)) not('fel läge eller sida på det lagda kortet', dist, mm(dist), rests);
      if (id === 'VAND-EGET' && startkort.n[1] > -0.999) not('vändningen börjar med fel sida', 1, plats, 0);
      R.forEach((r, t) => {
        if (t >= rests && (avstand(r.card.c, landning.c) > 0.001 || dot(r.card.n, landning.n) < 0.999 || dot(r.card.l, landning.l) < 0.999))
          not('det lagda kortet rör sig efter landningen', avstand(r.card.c, landning.c), mm(avstand(r.card.c, landning.c)), t);
        if (!t || t < (m.leavesShoe ?? 0) || t > rests) return;
        const c = r.card, prev = R[t - 1].card, sida = cross(c.n, c.l);
        const halvaHojden = Math.abs(c.l[1]) * CARD.height / 2 + Math.abs(sida[1]) * CARD.width / 2;
        if (id === 'VAND-EGET' && halvaHojden > 0.008) {
          const {hand, topp, mot} = m.made.kontakt ?? {hand: 'L', topp: 8, mot: 4};
          const finger = dynansKontakt(c, r[hand].p[topp], topp), motstod = dynansKontakt(c, r[hand].p[mot], mot);
          const luft = Math.max(finger.gap, motstod.gap);
          if (luft > 0.0015 || finger.sida * motstod.sida >= 0)
            not('det lyfta kortet saknar grepp på bägge sidor', Math.max(luft, 0), mm(Math.max(luft, 0)), t);
        }
        if (c.c[1] - halvaHojden < -0.002) not('kortet går genom filten', halvaHojden - c.c[1], mm(halvaHojden - c.c[1]), t);
        const andras = avstand(c.c, prev.c) > 0.0002 || dot(c.n, prev.n) < 0.99999 || dot(c.l, prev.l) < 0.99999;
        if (andras && (id !== 'GIV-EGET' || c.c[1] + halvaHojden > 0.004)) {
          const gap = kortAvstand(r, dolt || id === 'VAND-EGET');
          if (gap > 0.016) not('kortet rör sig utan handkontakt', gap, mm(gap), t);
        }
      });
    }
    const paBord = id === 'MARKER-IN' || id === 'MARKER-UT' || id === 'KORT-IN';
    if (paBord) m.frames.forEach((r, t) => {
      if (!Array.isArray(r.bord) || !r.bord.length) { not('bordets föremål saknas', 1, id, t); return; }
      for (const s of r.bord) {
        if (s.slag !== (id === 'KORT-IN' ? 'kortbunt' : 'marker') || !vec(s.c) || !Number.isInteger(s.antal) || s.antal < 1) { not('ogiltigt föremål på bordet', 1, id, t); continue; }
        const fore = t && m.frames[t - 1].bord?.find(x => x.plats === s.plats && x.slag === s.slag);
        if (fore && avstand(fore.c, s.c) > 0.0003 && s.plats !== 'lada') {
          const gap = Math.min(...sidor.flatMap(k => r[k].p.map(p => avstand(p, s.c))));
          // c är botten/mitten. Buntens ytterkant respektive markerns radie kan ligga mot fingertoppen.
          const radie = s.slag === 'kortbunt' ? Math.hypot(CARD.height, CARD.width) / 2 + s.antal * CARD.thickness : 0.02 + s.antal * 0.003;
          if (gap > radie + 0.016) not('bordets föremål flyttas utan handkontakt', gap - radie, mm(gap - radie), t);
        }
      }
      const n = r.bord.reduce((sum, item) => sum + item.antal, 0), forst = m.frames[0].bord?.reduce((sum, item) => sum + item.antal, 0);
      if (n !== forst) not('antalet föremål ändras under gesten', 1, String(n), t);
    });
  } catch (e) {
    not('rörelsen kan inte kontrolleras', 1, e instanceof Error ? e.message : String(e), 0);
  }
  const allaFynd = [...fynd.values()].map(({vad, rutor, varst, vid}) => ({vad, rutor, varst, vid}));
  return {fil: path.basename(fil), moment: id, rutor: antal, underlag, handledMotFonstretMm, fynd: allaFynd,
    sparrar: allaFynd.filter(f => !f.vad.includes('fingrar i varandra'))};
}
