// Spelet (fliken Spelet i studion): ett blackjackbord i serverns minne. Spelmotorn (spelmotorn/, fristående) äger skon,
// korten, reglerna och saldot; ordnaren (filmen/spelordnare.ts) gör varje stegs händelser till en väg genom dealerns ankare,
// och vägväljaren (filmen/vagvaljare.ts, genom klipp-routes.ts vagen) väljer en persons klipp för vägen. Här möts de tre:
//   GET  /api/spel                    bordet som det står: läget, dealern vars klipp spelas, och registren att välja bland
//   GET  /api/spel/platta, /kortatlas  bordet ensamt genom filmens kamera och kortbilderna, som sidan ritar under dealerns film
//   POST /api/spel {op, …}            ett drag: nytt (nytt bord, dealer och kamera), start (insatser), val (hit, stand, double),
//                                     forsakring (ta: true|false), samla (rundan samlas in). Svaret är läget efter draget och
//                                     planen: det spelet ropade, vägens steg med sitt klipp, slingan i väntan och det som saknas.
// Inget skrivs till disk: bordet finns så länge servern går, och ett nytt bord börjar om. Ett drag tas bara från studions
// egna sidor (adresser.ts fromStudio). Det dolda kortets valör finns aldrig i ett svar före vändningen (spelmotorn/session.ts).
import type {IncomingMessage, ServerResponse} from 'node:http';
import {createReadStream, existsSync} from 'node:fs';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fromStudio, KLIPP_MAPP} from './adresser.ts';
import {klippraderna, registren, vagen} from './klipp-routes.ts';
import {lasKatalog, type Katalog} from '../../lagret/filmregister.ts';
import {finnsI, kravFor, ordnare, ropAv, vilarI, type Handelse, type Rop, type Steg, type Vilan} from '../../filmen/spelordnare.ts';
import {createSession, SessionError, type Session, type Snapshot} from '../../spelmotorn/session.ts';
import {kortlagerFiler} from '../../filmen/kortlager.ts';
import {kortlagen} from './kortlagen.ts';
import {LIVE, LIVE_CAMERA, liveCardOutline, liveSee} from '../../standarden/table-live.ts';
import type {Vec3} from '../../standarden/space.ts';

/** Bordet ensamt med skon, genom filmens kamera, och kortbilderna (13 x 5 rutor: spader, hjärter, ruter, klöver, och ryggen först i sista raden). */
const BILDER: Record<string, string> = {'/api/spel/platta': 'filmen/efterarbete/plattor/platta-bord-med-sko.png', '/api/spel/kortatlas': 'dockan/bygge/modeller/bord/kort/kortatlas.png'};
/**
 * Kortets fyra hörn i bilden som andelar av bredden och höjden, i kortbildens ordning (uppe till vänster, nere till vänster,
 * nere till höger, uppe till höger; filmen/efterarbete/lagg-pa-bord.ts Kortspåret). Kortlagret: klippets film med ett hål där
 * kortet ritas, hörnen per ruta (flera lägen i en ruta är slutarens steg) och läget där klippet slutar.
 */
export type Kortlager = {film: string; lagen: Record<number, number[][]>; vila: number[] | null};

/** Ett liggande korts hörn i bilden på sin kortplats, i kortbildens ordning: kortets övre kortsida är den som ligger högst i bilden. */
function hornPaPlats(at: Vec3, turn: number): number[] | null {
  const p = liveCardOutline(at, turn).map(q => { const s = liveSee(q); return s ? [(s.x + 0.5) / LIVE_CAMERA.film.width, (s.y + 0.5) / LIVE_CAMERA.film.height] : null; });
  if (p.some(q => !q)) return null;
  // (konturen går runt kortet med en kortsida först (table-live.ts liveCardOutline): q0–q1 och q3–q2 är kortsidorna. Kortets
  // övre kortsida är den som ligger högst i bilden; längden i bilden säger inget, för ett liggande kort är hoptryckt på djupet)
  const q = p as number[][], uppe = q[0][1] + q[1][1] <= q[3][1] + q[2][1];
  let h = uppe ? [q[0], q[3], q[2], q[1]] : [q[2], q[1], q[0], q[3]];
  // (kortbilden får inte spegelvändas: i den här ordningen går hörnen åt samma håll som kortbildens egna)
  const yta = h.reduce((s, a, i) => { const b = h[(i + 1) % 4]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  if (yta > 0) h = [h[3], h[2], h[1], h[0]];
  return h.flat().map(v => Math.round(v * 1e5) / 1e5);
}
const PLATSER = new Map<string, Promise<Record<string, number[]>>>();
/** Kortplatsernas hörn i bilden för en docka: där dockan lägger kortet, annars livebordets regel (som filmen/efterarbete/kortplatser-i-bilden.ts). */
function platserFor(docka: string | null): Promise<Record<string, number[]>> {
  const nyckel = docka ?? '';
  if (!PLATSER.has(nyckel)) PLATSER.set(nyckel, (async () => {
    const dockans = new Map((docka ? (await kortlagen(docka).catch(() => ({lagen: []}))).lagen : []).map(l => [l.id, l]));
    return Object.fromEntries(Object.entries(LIVE.cards).flatMap(([id, c]) => { const l = dockans.get(id), h = hornPaPlats(l ? [l.x, 0, l.z] : c.at, l ? ((-l.vinkel * 180 / Math.PI) % 180 + 180) % 180 : c.turn); return h ? [[id, h]] : []; }));
  })());
  return PLATSER.get(nyckel)!;
}

/** Ett kort som sidan ritar det: valören och färgen (null: ryggen upp), och dragnumret som säger vilket kort i skon det är. */
export type Spelkort = {r: string | null; s: string | null; drag: number};
/** En hand vid en plats: korten, summan, insatsen och, när rundan är uppgjord, vad handen fick tillbaka (insatsen med). */
export type Spelhand = {plats: number; hand: number; kort: Spelkort[]; summa: number; mjuk: boolean; insats: number; klar: boolean; sprucken: boolean; blackjack: boolean; tillbaka: number | null};
/** Läget vid bordet efter ett drag. fas: null mellan rundorna, annars spelmotorns fas. val: dragen som går att göra nu. */
export type Spellage = {ver: number; saldo: number; fas: string | null; hander: Spelhand[]; dealern: Spelkort[]; dealernsSumma: number; doltDrag: number | null;
  aktivPlats: number | null; val: string[]; grans: {min: number; max: number}};
/** Ett klipp som spelar en bit av vägen: stegen det går (från index fran till index till i vägens ankare), filmen sidan spelar, och klippet i ord. */
export type Speldel = {fran: number; till: number; id: string | null; film: string | null; utskuren: string | null; skrivs: string | null; rad: string; fps: number | null; kort: Kortlager | null};
/** Ett rop med händelsen det kom ur: kortet som ges eller vänds (drag), så att sidan lägger kortet när ropets steg har spelats. */
export type Spelrop = Rop & {drag: number | null; kortplats: string | null};
/**
 * Planen för ett drag: ropen, vägens steg och ankare, klippen del för del, slingan medan spelet väntar och det som saknas
 * (schemat först, sedan klippen). slinga.still: när slingan saknar klipp, den utskurna filmen till ett klipp som börjar i samma ankare,
 * vars första ruta sidan visar stilla. slinga.varianter: de klipp han har valt som varianter för samma slinga (Karta, Klippen),
 * som sidan byter av grundklippet med i tur och ordning (Jakob 2026-12-03: en grundfilm där dealern bara tar ett andetag byts
 * av med andra klipp, automatiskt, utan att han ställer in hur ofta).
 */
export type Spelplan = {rop: Spelrop[]; steg: Steg[]; ankare: string[]; delar: Speldel[]; vilar: Vilan; slinga: {steg: Steg; del: Speldel | null; still: string | null; varianter: Speldel[]}; saknas: string[]};
export type Spelsvar = {dealer: string; namn: string; kamera: string; registren: {dealer: string; namn: string; kamera: string}[]; lage: Spellage; star: string; plan: Spelplan | null;
  /** Kortplatsernas hörn i bilden (D.C1–P7.C7), för de liggande korten. */
  platser: Record<string, number[]>; fel?: string};

type Bord = {session: Session; dealer: string; kamera: string; star: string; nr: number};
let bord: Bord | null = null, bordNr = 0;

/** Filmen sidan spelar för ett utskuret klipp: samma rutor utan utskärningen, på bordet det filmades vid (filmen/klipp.ts filnamn). */
const filmAv = (utskuren: string | null) => utskuren ? utskuren.replace(/\.utskuren-[0-9]+\.webm$/, '.mp4') : null;

function lageAv(s: Snapshot): Spellage {
  const r = s.view.round;
  const kort = (c: {r: string; s: string; shoeDraw: number}): Spelkort => ({r: c.r, s: c.s, drag: c.shoeDraw});
  return {ver: s.ver, saldo: s.balance, fas: r?.phase ?? null,
    hander: (r?.hands ?? []).map(h => ({plats: h.seat, hand: h.hand, kort: h.cards.map(kort), summa: h.total, mjuk: h.soft, insats: h.stake, klar: h.done, sprucken: h.busted, blackjack: h.natural, tillbaka: h.result})),
    dealern: (r?.dealer ?? []).map(kort), dealernsSumma: r?.dealerTotal ?? 0, doltDrag: r && !r.dealer.some(c => c.shoeDraw === r.holeDraw) ? r.holeDraw : null,
    aktivPlats: r?.activeSeat ?? null, val: s.legalActions.filter(a => a !== 'split'), grans: {min: s.limits.min, max: s.limits.max}};
}

/** Planen för ett drags händelser: ordnad från ankaret där dealern står, med personens klipp. */
async function planAv(rot: string, katalog: Katalog, b: Bord, handelser: readonly Handelse[], samlaIn: boolean, vilar: Vilan): Promise<Spelplan> {
  const rader = await klippraderna(rot, b.dealer, b.kamera);
  const finns = 'varfor' in rader ? () => false : finnsI(rader.rader.filter(r => r.utskuren && r.val !== 'bort'));
  // (ett rop per händelse, med händelsens kort: uppgörelsen ger flera rop, och de har inget kort)
  const kortplats = (r: Rop) => r.stadium === 'GIV' && r.plats !== null && r.kort !== null ? `${r.plats === 'D' ? 'D' : `P${r.plats}`}.C${r.kort}` : r.stadium === 'DEALERNS TUR' ? 'D.C2' : null;
  const rop: Spelrop[] = handelser.flatMap(h => ropAv([h]).map(r => ({...r, drag: (h.type === 'deal' || h.type === 'reveal') && typeof h.shoeDraw === 'number' ? h.shoeDraw : null, kortplats: kortplats(r)})));
  if (samlaIn) rop.push(...ropAv([], true).map(r => ({...r, drag: null, kortplats: null})));
  const {ordna, slingaI} = ordnare(katalog), o = ordna(rop, b.star, vilar, finns);
  const tom = (fran: number, till: number, steg: Steg): Speldel => ({fran, till, id: null, film: null, utskuren: null, skrivs: null, rad: `Inget klipp för ${steg.skrivs}`, fps: null, kort: null});
  /** Klippets kortlager, om dess två filer finns (filmen/kortlager.ts). */
  const kortlagerAv = async (utskuren: string): Promise<Kortlager | null> => {
    const f = kortlagerFiler(utskuren.slice(1));
    if (!existsSync(path.join(rot, f.film))) return null;
    try { const j = JSON.parse(await readFile(path.join(rot, f.spar), 'utf8')) as {kort?: {ruta: number; lagen: number[][]}[]; vila?: {horn?: number[]} | null};
      return {film: `/${f.film}`, lagen: Object.fromEntries((j.kort ?? []).map(k => [k.ruta, k.lagen])), vila: j.vila?.horn ?? null}; }
    catch { return null; }
  };
  const delarAv = async (steg: readonly Steg[], ankare: readonly string[]): Promise<{delar: Speldel[]; saknas: string[]}> => {
    if (!steg.length) return {delar: [], saknas: []};
    const v = 'varfor' in rader ? rader : await vagen(rot, b.dealer, b.kamera, ankare, [], undefined, kravFor(steg, katalog.stadier));
    if ('varfor' in v) return {delar: steg.map((s, i) => tom(i, i + 1, s)), saknas: [v.varfor]};
    return {delar: await Promise.all(v.delar.map(async d => d.src ? {fran: d.fran, till: d.till, id: d.id, film: filmAv(d.src), utskuren: d.src, skrivs: d.skrivs, rad: d.rad, fps: d.fps ?? null, kort: await kortlagerAv(d.src)} : tom(d.fran, d.till, steg[d.fran]))),
      saknas: v.delar.filter(d => !d.src).flatMap(d => steg.slice(d.fran, d.till).map(s => `Inget klipp för ${s.skrivs}${s.lagger ? ` (lägger ${s.lagger})` : ''}`))};
  };
  const vagens = await delarAv(o.steg, o.ankare), slinga = slingaI(vilar), slingans = await delarAv([slinga], [vilar, vilar]);
  const harSlinga = !!slingans.delar[0]?.film;
  // (slingans varianter: de klipp för samma slinga som han har valt som variant och som är utskurna, i registrets ordning,
  // vilken sekvens registret än räknar dem till: vilans varianter ur enbart ankarbilden har inget bord i sin rad och står
  // därför i en annan sekvens än grundklippet, men är samma vila i samma ankare)
  const varianter: Speldel[] = [];
  if (harSlinga && !('varfor' in rader)) { const v = await vagen(rot, b.dealer, b.kamera, [vilar, vilar], [], undefined, kravFor([slinga], katalog.stadier));
    if (!('varfor' in v)) for (const id of v.steg[0]?.bitar.find(x => x.till === 1)?.grupper.flatMap(g => g.varianter) ?? []) {
      const r = rader.rader.find(x => x.id === id); if (r?.utskuren && id !== slingans.delar[0].id) varianter.push({fran: 0, till: 1, id, film: filmAv(r.utskuren.src), utskuren: r.utskuren.src, skrivs: r.skrivs, rad: r.namn ?? r.rad, fps: null, kort: null}); } }
  const still = harSlinga || 'varfor' in rader ? null : rader.rader.find(r => r.utskuren && r.val !== 'bort' && r.ankare[0] === vilar)?.utskuren?.src ?? null;
  return {rop, steg: o.steg, ankare: o.ankare, delar: vagens.delar, vilar, slinga: {steg: slinga, del: harSlinga ? slingans.delar[0] : null, still, varianter},
    saknas: [...o.saknas, ...vagens.saknas, ...(slingans.delar[0]?.film ? [] : [`Ingen slinga i väntan: ${slinga.skrivs}`])]};
}

const lasKropp = (req: IncomingMessage) => new Promise<unknown>((resolve, reject) => {
  let text = '';
  req.setEncoding('utf8');
  req.on('data', (bit: string) => { text += bit; if (text.length > 20000) { reject(Error('för stort')); req.destroy(); } });
  req.on('end', () => { try { resolve(text ? JSON.parse(text) : {}); } catch { reject(Error('inte JSON')); } });
  req.on('error', reject);
});

/** GET och POST /api/spel, läst i mappen servern står i. */
export async function handleSpel(req: IncomingMessage, res: ServerResponse, port: number, pathname = '/api/spel'): Promise<void> {
  if (pathname !== '/api/spel') {
    const fil = BILDER[pathname];
    if (!fil || req.method !== 'GET') { res.writeHead(fil ? 405 : 404).end(); return; }
    const hel = path.join(process.cwd(), fil), s = await stat(hel).catch(() => null);
    if (!s) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'Content-Type': 'image/png', 'Content-Length': s.size, 'Cache-Control': 'no-cache'}); createReadStream(hel).pipe(res); return;
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
  const rot = process.cwd(), svara = (status: number, body: unknown) => { res.writeHead(status).end(JSON.stringify(body)); };
  if (req.method !== 'GET' && req.method !== 'POST') { res.writeHead(405, {Allow: 'GET, POST'}).end(); return; }
  const alla = (await registren(rot)).registren, katalog = await lasKatalog(rot);
  const nytt = (dealer: string, kamera: string): Bord => ({session: createSession(), dealer, kamera, star: 'A1S', nr: ++bordNr});
  if (!bord) { const forst = alla[0]; bord = nytt(forst?.dealer ?? '', forst?.kamera ?? ''); }
  const namn = () => alla.find(r => r.dealer === bord!.dealer && r.kamera === bord!.kamera)?.namn ?? bord!.dealer;
  // (dockan vars landningar kortplatserna följer: den som personens klipp är gjorda efter, lyft-viktor-… är viktor)
  const raderna = await klippraderna(rot, bord.dealer, bord.kamera), docka = 'varfor' in raderna ? null : /^[a-z0-9]+/.exec(bord.dealer)?.[0] ?? null;
  const platser = await platserFor(docka);
  const svar = (plan: Spelplan | null, fel?: string): Spelsvar => ({dealer: bord!.dealer, namn: namn(), kamera: bord!.kamera, registren: alla, lage: lageAv(bord!.session.state()), star: bord!.star, plan, platser, ...(fel ? {fel} : {})});
  // Vilan i väntan: planen utan rop, så att sidan har slingan att spela när den öppnas.
  const vantan = () => planAv(rot, katalog, bord!, [], false, bord!.star === 'A1V' || bord!.star === 'A1' ? bord!.star : 'A1S');
  if (req.method === 'GET') { svara(200, svar(await vantan())); return; }
  if (!fromStudio(req.headers, port)) { svara(403, {error: 'Bara från studion på den här datorn.'}); return; }
  let k: Record<string, unknown>;
  try { const kropp = await lasKropp(req); if (!kropp || typeof kropp !== 'object' || Array.isArray(kropp)) throw Error('inget drag'); k = kropp as Record<string, unknown>; }
  catch { svara(400, {error: 'Draget gick inte att läsa.'}); return; }

  if (k.op === 'nytt') {
    const dealer = typeof k.dealer === 'string' ? k.dealer : bord.dealer, kamera = typeof k.kamera === 'string' ? k.kamera : bord.kamera;
    if (!KLIPP_MAPP.test(dealer) || !KLIPP_MAPP.test(kamera) || !alla.some(r => r.dealer === dealer && r.kamera === kamera)) { svara(400, {error: 'Den dealern har inget filmregister från den kameran.'}); return; }
    bord = nytt(dealer, kamera);
    svara(200, svar(await vantan())); return;
  }
  const s = bord.session, fore = s.state(), r = fore.view.round, id = `b${bord.nr}-${fore.ver}`;
  let kommando: Record<string, unknown>;
  if (k.op === 'start') {
    const insatser = Array.isArray(k.insatser) ? k.insatser as {plats?: unknown; insats?: unknown}[] : [];
    kommando = {op: 'start', bets: insatser.filter(i => typeof i?.insats === 'number' && i.insats > 0).map(i => ({seat: i.plats, main: i.insats}))};
  } else if (k.op === 'val') {
    const hand = r?.hands[r.active];
    if (!hand || !['hit', 'stand', 'double'].includes(k.val as string)) { svara(422, svar(null, k.val === 'split' ? 'Delning går inte att spela än: schemat har ingen kortplats för en andra hand på en plats.' : 'Det draget går inte nu.')); return; }
    kommando = {op: 'act', seat: hand.seat, handIndex: hand.handIndex, action: k.val, roundId: fore.view.roundId, turnSeq: fore.view.turnSeq};
  } else if (k.op === 'forsakring') kommando = {op: 'insurance', roundId: fore.view.roundId, take: k.ta === true};
  else if (k.op === 'samla') kommando = {op: 'collect', roundId: fore.view.roundId};
  else { svara(400, {error: 'Okänt drag.'}); return; }

  let efter: Snapshot;
  try { efter = s.command({...kommando, requestId: id, expectedVersion: fore.ver}); }
  catch (e) { if (e instanceof SessionError) { svara(422, svar(null, ordOm(e))); return; } throw e; }
  // (dealern pekar på en plats när turen kommer dit, inte en gång till efter varje kort platsen tar)
  const hadeTuren = r?.phase === 'decisions' ? r.activeSeat : null, handelser = (efter.events as Handelse[]).filter(h => !(h.type === 'turn' && h.seat === hadeTuren));
  const samlaIn = k.op === 'samla', plan = await planAv(rot, katalog, bord, handelser, samlaIn, vilarI(samlaIn ? null : efter.view.round?.phase ?? null));
  bord.star = plan.ankare.at(-1) ?? bord.star;
  svara(200, svar(plan));
}

/** Spelmotorns nej i vanliga ord. */
function ordOm(e: SessionError): string {
  const ORD: Record<string, string> = {INSUFFICIENT_BALANCE: 'Saldot räcker inte.', INVALID_STAKE: 'Insatsen ligger utanför bordets gränser.', ROUND_IN_PROGRESS: 'Rundan pågår redan.',
    NO_ACTIVE_ROUND: 'Det finns ingen runda att spela i.', INVALID_SEAT: 'Välj minst en plats med en insats.', STALE_VERSION: 'Bordet har ändrats; läs om sidan.'};
  return ORD[e.code] ?? `Spelet sa nej (${e.code}).`;
}
