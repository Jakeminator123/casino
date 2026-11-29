// Skyddar: regeln om platserna (rotens AGENTS.md: plats 0 är dealern, plats 1 är närmast skon vid dealerns vänster och
// platserna går medurs sett uppifrån till plats 7 vid hans höger), sidorna (dealerns egna) och källornas namn (de heter
// danilo och frasse), i standarden (standarden/table-live.ts, standarden/standard.ts, Blenders avatar-auto-pipeline/scen/standard.yaml),
// i hans kortplan (placements/default.json, som beställningarna läser), i platsernas kameror (kameror.ts), i den mätta datan
// (live-bj/data: kortplatserna, lyften, segment.json, rorelser.json, spåren, monster.json, reling.json och
// mot-vart-bord.json) och i grunddockans rörelser (dockan/rorelser). Varje prov håller ett namn mot ett läge (ett kort,
// en ring, en hand, skon) och jämför platser vars lägen skiljer 0,85 m mellan plats 1 och plats 7, så att en speglad eller
// halvt bytt numrering faller vid ytterplatserna och inte bara vid plats 4, som är densamma åt båda hållen.
//   node --test standarden/tester/platserna.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {STANDARD} from '../standard.ts';
import {LIVE, liveShoeCard} from '../table-live.ts';
import {defaultPlan, type PlacementPlan} from '../../blackjack-dealer/src/placement-model.ts';
import {planAnswerOf} from '../../blackjack-dealer/tools/order-store.ts';
import {platsensKamera} from '../kameror.ts';
import type {Vec3} from '../space.ts';

const LIVEBJ = new URL('../../live-bj/data/', import.meta.url), D3 = new URL('../../dockan/rorelser/', import.meta.url);
const las = (dir: URL, fil: string) => JSON.parse(readFileSync(new URL(fil, dir), 'utf8'));
const SEATS = [1, 2, 3, 4, 5, 6, 7];
const near = (a: number, b: number, eps: number, what: string) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} mot ${b}`);
const golv = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Vinkeln kring filtens mitt (grader), som live-bj/verktyg/rorelser.py räknar en plats: punkten på filten (x, z). */
const vinkel = (p: readonly number[], c: readonly number[] = LIVE.felt.centre) => Math.atan2(p[2] - c[2], p[0] - c[0]) * 180 / Math.PI;
/** Index för den punkt i `lista` som ligger närmast `p` räknat i vinkel kring `c`. */
const narmastIVinkel = (p: readonly number[], lista: readonly (readonly number[])[], c: readonly number[] = LIVE.felt.centre) =>
  lista.map((q, i) => ({i, d: Math.abs(vinkel(q, c) - vinkel(p, c))})).sort((a, b) => a.d - b.d)[0].i;
const kort1 = (n: number) => LIVE.cards[`P${n}.C1`].at;
const insats = (n: number) => STANDARD.insatser().find(b => b.seat === n)!.at;
const KALLOR = ['danilo', 'frasse'];

test('the card places lie where they were measured, in the new names: seat 1 at the shoe, seat 7 farthest from it', () => {
  // (det fasta facit: samma kort ligger på samma ställe i meter före och efter bytet; P4 och dealerns kort står)
  const facit: Record<string, [number, number, number?]> = {
    'P1.C1': [0.4265, -1.2306, 51.3], 'P2.C1': [0.2922, -1.1044, 30.0], 'P3.C1': [0.1575, -1.0402, 13.9], 'P4.C1': [0.0155, -1.0251, 177.7],
    'P5.C1': [-0.0938, -1.0974, 166.1], 'P6.C1': [-0.2964, -1.1272, 150.0], 'P7.C1': [-0.4206, -1.2185, 128.7],
    'P1.C2': [0.4156, -1.2762, 44.0], 'P7.C2': [-0.3732, -1.2157, 136.0], 'P4.C2': [0.044, -1.0648, 179.0], 'D.C1': [-0.0272, -1.3601, 4.8],
  };
  for (const [id, [x, z, turn]] of Object.entries(facit)) {
    const c = LIVE.cards[id]; assert.ok(c, `saknar ${id}`);
    near(c.at[0], x, 1e-9, `${id} x`); near(c.at[2], z, 1e-9, `${id} z`); assert.equal(c.at[1], 0, `${id} y`);
    if (turn !== undefined) near(c.turn, turn, 1e-9, `${id} vridningen`);
  }
  // (kortplatserna står i platsordning, plats 1 först)
  const ordning = Object.keys(LIVE.cards).filter(id => id.startsWith('P')).map(id => Number(id[1]));
  assert.deepEqual(ordning, [...ordning].sort((a, b) => a - b), 'kortplatserna i platsordning');
});

test('seat 1 is nearest the shoe: the distance from Pn.C1 to the shoe card grows from 1 to 7, and x falls with the seat', () => {
  const sko = liveShoeCard().centre;
  for (let n = 2; n <= 7; n++) assert.ok(golv(kort1(n), sko) > golv(kort1(n - 1), sko), `P${n}.C1 längre från skon än P${n - 1}.C1`);
  assert.ok(golv(kort1(1), sko) < 0.25 && golv(kort1(7), sko) > 0.85, 'plats 1 vid skon, plats 7 vid andra änden');
  // the shoe stands at the dealer's left (+x), so seat 1 is at +x and seat 7 at −x (the picture's left)
  assert.ok(LIVE.shoe.foot.byDealer[0] > 0.4, 'skon vid dealerns vänster');
  for (let n = 2; n <= 7; n++) {
    assert.ok(kort1(n)[0] < kort1(n - 1)[0], `x för P${n}.C1 under P${n - 1}.C1`);
    assert.ok(LIVE.betMarks[n - 1][0] < LIVE.betMarks[n - 2][0], `x för insatsmärke ${n} under ${n - 1}`);
  }
  const bets = STANDARD.insatser();
  assert.deepEqual(bets.map(b => b.seat), SEATS);
  for (const b of bets) assert.ok(b.at[2] > kort1(b.seat)[2], `insatsmärket för plats ${b.seat} framför dess första kort`);
});

test('the bet mark nearest Pn.C1 is the one the standard gives seat n', () => {
  const bets = STANDARD.insatser();
  for (const n of SEATS) {
    const narmast = [...bets].sort((a, b) => golv(a.at, kort1(n)) - golv(b.at, kort1(n)))[0];
    assert.equal(narmast.seat, n, `insatsmärket närmast P${n}.C1`);
  }
});

test('a card place taken from the mirrored seat names the mirrored seat (8 − n), and one taken from its own seat its own', () => {
  for (const [id, c] of Object.entries(LIVE.cards)) {
    const m = /^P(\d)\.C\d$/.exec(id); if (!m) continue;
    const n = Number(m[1]), spegel = /^spegel av P(\d)\.C\d/.exec(c.turnFrom), som = /^som P(\d)\.C\d/.exec(c.turnFrom);
    if (spegel) { assert.equal(Number(spegel[1]), 8 - n, `${id}: ${c.turnFrom}`); assert.notEqual(Number(spegel[1]), n, id); }
    if (som) assert.equal(Number(som[1]), n, `${id}: ${c.turnFrom}`);
    // (en härledd plats: läget ur den egna platsens första kort, steget ur spegelplatsens)
    for (const [, k] of c.turnFrom.matchAll(/läget P(\d)/g)) assert.equal(Number(k), n, `${id}: ${c.turnFrom}`);
    for (const [, k] of c.turnFrom.matchAll(/steget från P(\d)/g)) assert.equal(Number(k), 8 - n, `${id}: ${c.turnFrom}`);
    assert.ok(spegel || som || c.turnFrom === 'mätt', `${id}: ${c.turnFrom}`);
  }
});

test('every hand at rest called "plats n" lies, by angle round the felt, nearest the bet mark of seat n', () => {
  const bets = STANDARD.insatser().map(b => b.at);
  let provade = 0;
  for (const [kalla, d] of Object.entries(LIVE.dealer.styles)) {
    for (const h of d.handsAtRest) {
      for (const [ord, grepp] of [[h.left, h.leftGrip], [h.right, h.rightGrip]] as const) {
        const m = /^plats (\d)$/.exec(ord); if (!m || !grepp) continue;
        assert.equal(narmastIVinkel(grepp, bets) + 1, Number(m[1]), `${kalla}: ${ord} vid ${grepp}`); provade++;
      }
    }
  }
  assert.ok(provade >= 4, `${provade} vilor vid en plats`);
});

test('the live set-up is copied into table-live.ts: the card places and the bet marks in the same order', () => {
  const u = las(LIVEBJ, 'uppsattning.json');
  for (const n of SEATS) {
    const mitt = u.card_places[`seat ${n}`].card_1.middle;
    near(mitt[0], kort1(n)[0], 0.001, `seat ${n} kort 1 x`); near(mitt[2], kort1(n)[2], 0.001, `seat ${n} kort 1 z`);
  }
  (u.bet_marks.seats as Vec3[]).forEach((b, i) => { near(b[0], LIVE.betMarks[i][0], 0.001, `insatsmärke ${i + 1} x`); near(b[2], LIVE.betMarks[i][2], 0.001, `insatsmärke ${i + 1} z`); });
  // (vilorna i uppsättningen har samma platser som table-live.ts, ord för ord)
  for (const kalla of KALLOR) {
    const ur = u.dealer[kalla].hands_at_rest.places.map((p: {left_called: string; right_called: string}) => [p.left_called, p.right_called].map(s => s.replace(/^seat (\d)$/, 'plats $1')));
    const har = LIVE.dealer.styles[kalla as keyof typeof LIVE.dealer.styles].handsAtRest.map(h => [h.left, h.right]);
    for (let i = 0; i < har.length; i++) for (let s = 0; s < 2; s++) if (/^plats \d$/.test(har[i][s])) assert.equal(har[i][s], ur[i][s], `${kalla} vila ${i}`);
  }
});

test('the two numbering sources in live-bj agree, and seat 1 is the ring at the shoe', () => {
  const scen = las(LIVEBJ, 'scen.json'), givar = las(LIVEBJ, 'givar.json'), u = las(LIVEBJ, 'uppsattning.json');
  // (scen.json räknar meter som [x, avståndet fram]; kring bågens mitt i samma form)
  const c = scen.table.arc.centreM as number[], xz = (m: number[]) => [m[0], 0, -m[1]], cxz = xz(c);
  const ringar = (scen.seatsUiM as number[][]).map(xz);
  assert.equal(ringar.length, 7);
  for (let i = 1; i < 7; i++) assert.ok(ringar[i][0] < ringar[i - 1][0], `ring ${i + 1} till vänster om ring ${i} (dealerns)`);
  for (let i = 1; i < 7; i++) assert.ok((scen.seatsUiPx[i] as number[])[0] < (scen.seatsUiPx[i - 1] as number[])[0], `ring ${i + 1} till vänster i bilden om ring ${i}`);
  // the order of the rings (seatsUiM) and the names seatN in the cards and the places are one numbering
  for (const n of SEATS) assert.equal(narmastIVinkel(xz(scen.places[`seat${n}`].m), ringar, cxz) + 1, n, `scen.json places.seat${n}`);
  let kort = 0;
  for (const k of givar.cards) {
    const m = /^seat(\d)$/.exec(k.to?.place ?? ''); if (!m) continue;
    assert.equal(narmastIVinkel(xz(k.to.m), ringar, cxz) + 1, Number(m[1]), `givar.json kort ${k.stretch}/${k.id} till ${k.to.place}`); kort++;
  }
  assert.ok(kort > 150, `${kort} kort till en plats`);
  for (const n of SEATS) assert.equal(narmastIVinkel(u.card_places[`seat ${n}`].card_1.middle, u.bet_marks.seats, u.felt.arc_centre) + 1, n, `uppsattning.json seat ${n}`);
  // no seat 0 or 8 has come about
  const text = ['scen.json', 'givar.json', 'uppsattning.json', 'rorelser.json', 'segment.json'].map(f => readFileSync(new URL(f, LIVEBJ), 'utf8')).join('\n');
  assert.doesNotMatch(text, /seat ?[08]\b|"plats": ?[08]\b|[HV]3P[08]\b|plats [08]\b/, 'en plats 0 eller 8');
});

test('each lift in live-bj lands at its own seat, says so in its name, and its side word is the dealer\'s own', () => {
  const u = las(LIVEBJ, 'uppsattning.json'), bets = STANDARD.insatser().map(b => b.at), dir = new URL('lyft/', LIVEBJ);
  let givar = 0;
  for (const fil of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const l = las(dir, fil), namn = /^([a-z]+)-(?:(mitten|vanster|hoger)-)?plats-(\d)(?:-kort-(\d))?\.json$/.exec(fil);
    assert.ok(KALLOR.includes(l.dealer), `${fil}: källan ${l.dealer}`);
    assert.ok(fil.startsWith(`${l.dealer}-`), `${fil} börjar med källan ${l.dealer}`);
    if (l.kind === 'waiting') { assert.match(fil, /^[a-z]+-vantan-\d\.json$/); continue; }
    assert.ok(namn, `${fil}: ett lyfts namn`);
    const n = Number(namn[3]); assert.equal(l.to, `seat ${n}`, `${fil}: platsen i namnet`);
    assert.equal(narmastIVinkel(l.landed.at, bets) + 1, n, `${fil}: landar närmast insatsmärket för plats ${n}`);
    if (l.landed.card !== null) {
      const plats = u.card_places[`seat ${n}`][`card_${l.landed.card}`].middle;
      assert.ok(golv(l.landed.at, plats) <= 0.06, `${fil}: ${Math.round(golv(l.landed.at, plats) * 1000)} mm från seat ${n} kort ${l.landed.card}`);
    }
    if (namn[4]) assert.equal(l.landed.card, Number(namn[4]), `${fil}: kortet i namnet`);
    if (namn[2] === 'vanster') assert.ok(l.landed.at[0] > 0, `${fil}: dealerns vänster är +x`);
    if (namn[2] === 'hoger') assert.ok(l.landed.at[0] < 0, `${fil}: dealerns höger är −x`);
    if (namn[2] === 'mitten') assert.equal(n, 4, fil);
    givar++;
  }
  assert.ok(givar >= 13, `${givar} givar`);
});

test('every motion of grunddockan to a card place goes to the place its name says, and its card lies there', () => {
  const kallor = Object.keys(LIVE.dealer.styles);
  let filer = 0;
  for (const fil of readdirSync(D3)) {
    const m = /^lyft-grund-(bytet-)?p(\d)(c2)?-([a-z]+)\.json$/.exec(fil); if (!m) continue;
    const r = las(D3, fil), id = `P${m[2]}.C${m[3] ? 2 : 1}`, k = r.made.kalla;
    assert.equal(r.to[0], id, `${fil}: to[0]`);
    assert.ok(kallor.includes(m[4]) && k.dealer === m[4], `${fil}: källan ${k.dealer}`);
    const kortet = r.frames[r.rests].card.c;
    assert.ok(golv(kortet, LIVE.cards[id].at) <= 0.011, `${fil}: kortet ${Math.round(golv(kortet, LIVE.cards[id].at) * 1000)} mm från ${id}`);
    if (k.akta) assert.equal(k.kortetIFilmen.kortplats, id, `${fil}: en äkta giv lades på sin egen kortplats i filmen`);
    else assert.ok(LIVE.cards[k.riktadFran], `${fil}: riktad om från ${k.riktadFran}`);
    assert.ok(existsSync(new URL(`../../${k.lyft}`, D3)), `${fil}: lyftet ${k.lyft} finns`);
    // (lyftets plats i namnet är källgivens: dess egen kortplats eller den den är riktad om från)
    const lyftPlats = /plats-(\d)/.exec(k.lyft)?.[1], fran = k.akta ? id : k.riktadFran;
    assert.equal(`P${lyftPlats}`, fran.split('.')[0], `${fil}: lyftet ${k.lyft} mot ${fran}`);
    filer++;
  }
  assert.equal(filer, 56, 'hela givar och byten till varje kortplats från båda källorna');
});

test('the collection points each card place at a motion to that place, under the short name editor and tools use', () => {
  const s = las(D3, 'samling-grund.json'), platser = Object.keys(LIVE.cards).filter(id => /^P\d\.C[12]$/.test(id));
  assert.deepEqual(Object.keys(s.kortplatser), platser, 'kortplatserna i platsordning');
  const korta = (id: string) => `p${id[1]}${id.endsWith('C2') ? 'c2' : ''}`;
  assert.deepEqual(Object.keys(s.forval).filter(k => /^p\d/.test(k)), platser.map(korta));
  for (const id of platser) {
    const k = s.kortplatser[id], namn = s.forval[korta(id)];
    assert.equal(namn, k.forval, `${id}: förvalet`);
    assert.match(namn, new RegExp(`^lyft-grund-${korta(id)}-(${KALLOR.join('|')})$`), `${id}: ${namn}`);
    assert.equal(las(D3, `${namn}.json`).to[0], id, `${namn}.json går till ${id}`);
    for (const v of k.varianter) {
      assert.equal(v.kortplats, id); assert.ok(KALLOR.includes(v.kalla), v.kalla);
      assert.equal(v.hela, `lyft-grund-${korta(id)}-${v.kalla}`); assert.equal(v.bytet, `lyft-grund-bytet-${korta(id)}-${v.kalla}`);
      if (v.riktadFran) assert.ok(LIVE.cards[v.riktadFran], v.riktadFran);
    }
  }
  for (const v of ['vantan-1', 'vantan-2', 'till-skon', 'hem']) assert.ok(existsSync(new URL(`${s.forval[v]}.json`, D3)), `förvalet ${v}`);
  assert.deepEqual(s.kallor, KALLOR.map(dealer => ({dealer, namn: dealer[0].toUpperCase() + dealer.slice(1)})));
});

test('the källor are the two real dealers, danilo and frasse, everywhere one is a key, a field or part of a file name', () => {
  assert.deepEqual(Object.keys(LIVE.dealer.styles), KALLOR);
  for (const gammal of ['kameran', 'bordet']) {
    assert.ok(!existsSync(new URL(`stil-${gammal}.json`, LIVEBJ)), `stil-${gammal}.json`);
    for (const dir of ['lyft/', 'spar/']) assert.ok(!readdirSync(new URL(dir, LIVEBJ)).some(f => f.startsWith(`${gammal}-`)), `${dir}${gammal}-*`);
  }
  for (const k of KALLOR) assert.equal(las(LIVEBJ, `stil-${k}.json`).dealer, k);
  const u = las(LIVEBJ, 'uppsattning.json'); assert.deepEqual(Object.keys(u.dealer), KALLOR);
  const r = las(LIVEBJ, 'rorelser.json'); assert.deepEqual(Object.keys(r.styles), KALLOR);
  for (const f of readdirSync(new URL('spar/', LIVEBJ))) { const s = las(new URL('spar/', LIVEBJ), f); assert.ok(KALLOR.includes(s.dealer) && f.startsWith(`${s.dealer}-`), `spar/${f}`); }
  const seg = las(LIVEBJ, 'segment.json');
  assert.deepEqual(Object.values(seg.dealrar as Record<string, {dealer: string}>).map(d => d.dealer), KALLOR, 'filmens dealer A och B');
  for (const rad of seg.att_lyfta as {dealer?: string; finns_i_filmen?: boolean}[]) if (rad.finns_i_filmen !== false) assert.ok(KALLOR.includes(rad.dealer ?? ''), `att_lyfta: källan ${rad.dealer}`);
  for (const fil of readdirSync(D3).filter(f => f.endsWith('.json'))) {
    const k = las(D3, fil).made?.kalla;
    if (k) assert.ok(KALLOR.includes(k.dealer), `${fil}: källan ${k.dealer}`);
  }
});

test('the källa is said once: one field `dealer` where a file needs it, the key alone where the key is his name', () => {
  // (fälten som sade samma sak två gånger efter namnbytet är borta: style och docka i lyften, stil i spåren, segmenten
  // och rörelserna, och name bredvid nyckeln)
  const BORTA = ['style', 'stil', 'name'];
  const dubbla = (o: Record<string, unknown>, vad: string, falt = [...BORTA, 'docka']) => { for (const f of falt) assert.ok(!(f in o), `${vad}: fältet ${f}`); };
  for (const [k, d] of Object.entries(LIVE.dealer.styles)) dubbla(d, `LIVE.dealer.styles.${k}`);
  for (const dir of ['lyft/', 'spar/']) for (const f of readdirSync(new URL(dir, LIVEBJ)).filter(f => f.endsWith('.json'))) dubbla(las(new URL(dir, LIVEBJ), f), `${dir}${f}`);
  for (const k of KALLOR) dubbla(las(LIVEBJ, `stil-${k}.json`), `stil-${k}.json`);
  for (const [k, d] of Object.entries(las(LIVEBJ, 'uppsattning.json').dealer as Record<string, Record<string, unknown>>)) { dubbla(d, `uppsattning.json dealer.${k}`); assert.ok(!('dealer' in d), `uppsattning.json dealer.${k}: nyckeln säger det`); }
  for (const [k, d] of Object.entries(las(LIVEBJ, 'rorelser.json').styles as Record<string, Record<string, unknown>>)) { dubbla(d, `rorelser.json styles.${k}`); assert.ok(!('dealer' in d), `rorelser.json styles.${k}: nyckeln säger det`); }
  const seg = las(LIVEBJ, 'segment.json');
  for (const [k, d] of Object.entries(seg.dealrar as Record<string, Record<string, unknown>>)) dubbla(d, `segment.json dealrar.${k}`);
  for (const rad of seg.att_lyfta as Record<string, unknown>[]) dubbla(rad, 'segment.json att_lyfta');
  // (grunddockans rörelser: källan står i made.kalla.dealer och ingen fil säger den en gång till; samlingens `docka` är dockan)
  for (const fil of readdirSync(D3).filter(f => f.endsWith('.json'))) {
    const r = las(D3, fil); dubbla(r, fil, BORTA);
    if (r.made?.kalla) dubbla(r.made.kalla, `${fil} made.kalla`);
    for (const k of r.kallor ?? []) dubbla(k, `${fil} kallor`);
  }
});

// ---- hans kortplan, som Beställ och beställningarna läser (tools/order-store.ts planAnswerOf, tools/order-images.ts planQuad) ----
// (the plan still carries the shoe's old place, a field placement-model.ts reads past: the shoe in the plan's own picture)
const PLAN = las(new URL('../../blackjack-dealer/placements/', import.meta.url), 'default.json') as PlacementPlan & {shoe: {native: {u: number; v: number}}};

test('the card plan counts the seats as the standard: its P1.C1 lies on the shoe\'s side in its own picture, every seat on the side the standard has it', () => {
  const u = (id: string) => PLAN.targets[id].geometry.native.u, mitt = (u('D.C1') + u('D.C2')) / 2, bredd = PLAN.targets['P4.C1'].geometry.native.width;
  assert.ok(PLAN.shoe.native.u > mitt, 'skon till höger i planens bild, vid dealerns vänster');
  assert.ok(u('P1.C1') > mitt && u('P7.C1') < mitt, 'P1.C1 på skons sida, P7.C1 på den andra');
  for (let n = 2; n <= 7; n++) assert.ok(u(`P${n}.C1`) < u(`P${n - 1}.C1`), `P${n}.C1 till vänster i bilden om P${n - 1}.C1`);
  // (planen i bildens u, standarden i meter med +x åt dealerns vänster: samma sida om bordets mitt, dealerns egna kort)
  const x = (id: string) => LIVE.cards[id].at[0], mittS = (x('D.C1') + x('D.C2')) / 2;
  for (const n of SEATS) for (const k of [1, 2]) {
    const id = `P${n}.C${k}`, a = u(id) - mitt, b = x(id) - mittS;
    if (n === 4) { assert.ok(Math.abs(a) < bredd && Math.abs(b) < 0.063, `${id} framför dealern i båda`); continue; }
    assert.equal(Math.sign(a), Math.sign(b), `${id}: planen ${a > 0 ? 'till höger' : 'till vänster'} om mitten i bilden, standarden vid dealerns ${b > 0 ? 'vänster' : 'höger'}`);
  }
  // the seats whose card the left hand from the shoe lays across her body are the ones at her right, P5–P7 (order-model.ts crossesBody)
  const svar = planAnswerOf(PLAN, {path: 'placements/default.json', sha256: ''});
  assert.deepEqual(Object.values(svar.seats).filter(s => s.crosses).map(s => s.target).sort(), ['P5.C1', 'P5.C2', 'P6.C1', 'P6.C2', 'P7.C1', 'P7.C2']);
  // a plan made anew (placement-model.ts defaultPlan) counts the same way
  const ny = defaultPlan().targets;
  assert.ok(ny['P1.C1'].geometry.native.u > 0.5 && ny['P7.C1'].geometry.native.u < 0.5, 'defaultPlan: P1.C1 till höger i bilden');
});

// ---- live-bj/data: varje plats i ett namn mot läget i filmen (ringarna i scen.json, kortens landning i givar.json) ----
const SCEN = las(LIVEBJ, 'scen.json'), GIVAR = las(LIVEBJ, 'givar.json');
const xzS = (m: readonly number[]) => [m[0], 0, -m[1]], RINGAR = (SCEN.seatsUiM as number[][]).map(xzS), MITTEN = xzS(SCEN.table.arc.centreM);
/** Platsen vars ring ligger närmast i vinkel kring bågens mitt, för en punkt i scen.json:s meter ([x, bort från kameran]). */
const ringen = (m: readonly number[]) => narmastIVinkel(xzS(m), RINGAR, MITTEN) + 1;
type Landning = {landed: number; to: {place: string; m: number[]}};
const LANDAR = (GIVAR.cards as {landed: number; to?: {place: string; m: number[]}}[]).filter((k): k is Landning => /^seat\d$/.test(k.to?.place ?? ''));
/** Kortet i givar.json som kommer att ligga stilla i sekund `t` (inom en tredjedels ruta), eller null. */
const landning = (t: number) => { const k = LANDAR.filter(k => Math.abs(k.landed - t) < 0.02); return k.length === 1 ? k[0] : null; };

test('segment.json: every piece, pose, count and row at a seat names the seat its card lands at or its hand lies at', () => {
  const seg = las(LIVEBJ, 'segment.json');
  type Stycke = {id: string; kat: string; plats?: number | string | null; kort?: number | null; punkt?: number[]; kortet_ligger_s?: number; till_lage?: string | null};
  const alla: (Stycke & {dealer: string; hand: string})[] = [];
  for (const [dealer, d] of Object.entries(seg.stycken as Record<string, Record<string, Stycke[]>>)) for (const [hand, lista] of Object.entries(d)) for (const s of lista) alla.push({...s, dealer, hand});
  let givar = 0, vid = 0;
  for (const s of alla) {
    if (typeof s.plats !== 'number') continue;
    const k = s.kat === 'GIV' && typeof s.kortet_ligger_s === 'number' ? landning(s.kortet_ligger_s) : null;
    if (k) { assert.equal(ringen(k.to.m), s.plats, `${s.id}: given till plats ${s.plats}, kortet landar vid ${k.to.place}`); givar++; }
    if (s.punkt) { assert.equal(ringen(s.punkt), s.plats, `${s.id} (${s.kat}): handen vid plats ${s.plats}`); vid++; }
    const lage = /^[HV]3P(\d)$/.exec(s.till_lage ?? '');
    if (lage) assert.equal(Number(lage[1]), s.plats, `${s.id}: ${s.till_lage} och plats ${s.plats}`);
  }
  assert.ok(givar >= 90 && vid >= 25, `${givar} givar och ${vid} händer vid en plats`);
  type Dealer = {lagen: Record<string, {mitt_m: number[]}>; kategorier: Record<string, {per_plats?: Record<string, number>}>; basta?: {id?: string; plats?: unknown; kort?: unknown}[]};
  const dealrar = seg.dealrar as Record<string, Dealer>, hander: Record<string, string> = {höger: 'hoger', vänster: 'vanster'};
  for (const [dealer, d] of Object.entries(dealrar)) {
    // (lägena vid en plats ligger vid platsens ring)
    for (const [lage, v] of Object.entries(d.lagen)) { const m = /^[HV]3P(\d)$/.exec(lage); if (m) assert.equal(ringen(v.mitt_m), Number(m[1]), `${dealer} ${lage} vid ${v.mitt_m}`); }
    // (räkningen per plats är styckenas egen)
    for (const [namn, v] of Object.entries(d.kategorier)) {
      if (!v.per_plats) continue;
      const [kat, hand] = namn.split(' '), egen: Record<string, number> = {};
      for (const s of alla) if (s.dealer === dealer && s.hand === hander[hand] && s.kat === kat && s.plats != null) egen[String(s.plats)] = (egen[String(s.plats)] ?? 0) + 1;
      assert.deepEqual(v.per_plats, egen, `${dealer} ${namn} per_plats`);
    }
  }
  // (raderna att lyfta och de bästa styckena säger samma plats och kort som sitt stycke)
  const stycke = new Map(alla.map(s => [s.id, s]));
  let rader = 0;
  for (const r of [...seg.att_lyfta as {id?: string; plats?: unknown; kort?: unknown}[], ...Object.values(dealrar).flatMap(d => d.basta ?? [])]) {
    const s = r.id ? stycke.get(r.id) : undefined; if (!s) continue;
    assert.deepEqual([r.plats ?? null, r.kort ?? null], [s.plats ?? null, s.kort ?? null], `${r.id}: raden och stycket`); rader++;
  }
  assert.ok(rader >= 150, `${rader} rader`);
});

test('rorelser.json: a deal to "seat n" is the card that lands at seat n, and the counts per seat and per hand are the pieces\' own', () => {
  type Bit = {kind: string; to?: string; card?: {lies_still?: number}; left_at?: string; right_at?: string; begins?: string};
  type Kalla = {pieces: Bit[]; kinds: Record<string, {per_seat?: Record<string, {count: number}>; hands_at?: Record<string, number>; begins?: Record<string, number>}>};
  let givar = 0;
  for (const [kalla, s] of Object.entries(las(LIVEBJ, 'rorelser.json').styles as Record<string, Kalla>)) {
    for (const p of s.pieces) {
      const m = /^seat (\d)$/.exec(p.to ?? ''), k = m && typeof p.card?.lies_still === 'number' ? landning(p.card.lies_still) : null;
      if (k) { assert.equal(ringen(k.to.m), Number(m![1]), `${kalla}: ${p.kind} till ${p.to}, kortet landar vid ${k.to.place}`); givar++; }
    }
    const raknat = (bitar: Bit[], nyckel: (p: Bit) => string | undefined) => { const n: Record<string, number> = {}; for (const p of bitar) { const k = nyckel(p); if (k) n[k] = (n[k] ?? 0) + 1; } return n; };
    const tillPlats = s.pieces.filter(p => p.kind === 'card from the shoe' && /^seat \d$/.test(p.to ?? ''));
    const kind = s.kinds['card from the shoe to a seat'];
    assert.deepEqual(Object.fromEntries(Object.entries(kind.per_seat ?? {}).map(([k, v]) => [k, v.count])), raknat(tillPlats, p => p.to), `${kalla} per_seat`);
    assert.deepEqual(kind.begins, raknat(tillPlats, p => p.begins), `${kalla} begins`);
    assert.deepEqual(s.kinds.waiting.hands_at, raknat(s.pieces.filter(p => p.kind === 'waiting'), p => `L ${p.left_at} | R ${p.right_at}`), `${kalla} hands_at`);
  }
  assert.ok(givar >= 60, `${givar} givar`);
});

test('the two tracks (live-bj/data/spar) lie at their own seat: the card at rest, the lift and the name say the same', () => {
  const dir = new URL('spar/', LIVEBJ);
  for (const f of readdirSync(dir)) {
    const s = las(dir, f), vila = (s.rutor_per_ruta as {f: number; kort?: {mitt_m?: number[]}}[]).find(r => r.f === s.ligger_still_ruta)?.kort?.mitt_m;
    assert.equal(f, `${s.namn}.json`); assert.equal(s.namn, `${s.dealer}-plats-${s.plats}-kort-${s.kort}`);
    assert.ok(vila, `${f}: kortet när det ligger still`); assert.equal(ringen(vila!), s.plats, `${f}: kortet ligger vid plats ${s.plats}`);
    assert.equal(las(new URL('lyft/', LIVEBJ), s.lyft).to, `seat ${s.plats}`, `${f}: lyftet ${s.lyft}`);
  }
});

test('the sides in live-bj/data are the dealer\'s own: the head turns toward the shoe at his left, the tray lies at his right, and every pair runs from seat 1', () => {
  // monster.json: a plus turn of the head is toward the side head_turn_plus names; the head follows his left hand, so when it
  // reaches to the picture's right (the shoe, his left) the turn grows
  for (const [dealer, d] of Object.entries(las(LIVEBJ, 'monster.json').dealers as Record<string, {head_turn_plus: string; rest: {wrist_L_px: number[]; wrist_R_px: number[]}; reach: {L: Record<string, {head_turn: number}>}}>)) {
    const bins = Object.entries(d.reach.L).map(([k, v]) => ({lo: parseFloat(k), turn: v.head_turn})).sort((a, b) => a.lo - b.lo);
    const vrid = bins.at(-1)!.turn - bins[0].turn;
    assert.ok(Math.abs(vrid) > 10, `${dealer}: huvudet följer vänsterhanden (${vrid}°)`);
    assert.equal(d.head_turn_plus, vrid > 0 ? 'left' : 'right', `${dealer}: plus är mot den sida huvudet vrids när vänsterhanden når mot skon`);
    assert.ok(d.rest.wrist_L_px[0] > d.rest.wrist_R_px[0], `${dealer}: vänsterhanden till höger i bilden`);
  }
  // reling.json: the tray behind his edge at his right (the box's side, −x), its left side toward the table's middle
  const tray = las(LIVEBJ, 'reling.json').tray, mean = (pts: number[][]) => pts.reduce((s, p) => s + p[0], 0) / pts.length;
  near(tray.left, LIVE.shelf.left, 1e-9, 'brickans vänstra sida och LIVE.shelf.left'); near(tray.back, LIVE.shelf.back, 1e-9, 'brickans bakkant');
  assert.ok(tray.right < tray.left && tray.left < 0 && LIVE.box.foot[0][0] < 0, 'brickan vid dealerns höger, dess vänstra sida mot mitten');
  assert.ok(mean(tray.readPx.left_side) > mean(tray.readPx.right_side), 'dealerns vänster är till höger i bilden');
  // mot-vart-bord.json: each pair is seat 1, then seat 7 (overlagg.py)
  const par = las(LIVEBJ, 'mot-vart-bord.json').seats_spread_sideways as Record<string, [number, number]>;
  for (const [namn, [ett, sju]] of Object.entries(par)) assert.ok(ett > 0 && sju < 0, `${namn}: plats 1 (${ett}) vid skon, plats 7 (${sju}) vid andra änden`);
  near(par.theirs_bet_marks[0], SCEN.seatsUiM[0][0], 6e-4, 'insatsmärke 1'); near(par.theirs_bet_marks[1], SCEN.seatsUiM[6][0], 6e-4, 'insatsmärke 7');
  near(par.theirs_cards_land[0], SCEN.places.seat1.m[0], 6e-4, 'plats 1:s kort'); near(par.theirs_cards_land[1], SCEN.places.seat7.m[0], 6e-4, 'plats 7:s kort');
});

test('Blender\'s standard (avatar-auto-pipeline/scen/standard.yaml) has every card place and bet ring where the standard has it, under the same name', () => {
  const yaml = readFileSync(new URL('../../avatar-auto-pipeline/scen/standard.yaml', import.meta.url), 'utf8');
  const kant = Number(/dealerkant_lins_z: (-?[\d.]+)/.exec(yaml)![1]), bakat = (at: readonly number[]) => -(at[2] - kant); // (Y = -(z - kanten), X = x)
  const kort = [...yaml.matchAll(/^ {2}(P\d\.C\d|D\.C\d): \{pos: \[(-?[\d.]+), (-?[\d.]+), /gm)];
  assert.ok(kort.length >= 20, `${kort.length} kortplatser`);
  for (const [, id, X, Y] of kort) {
    const c = LIVE.cards[id]; assert.ok(c, `${id} finns i standarden`);
    near(Number(X), c.at[0], 1e-4, `${id} X`); near(Number(Y), bakat(c.at), 1e-4, `${id} Y`);
  }
  const ringar = [...yaml.split(/^bet_ringar:/m)[1].split(/^\S/m)[0].matchAll(/^ {4}P(\d): \[(-?[\d.]+), (-?[\d.]+), /gm)];
  assert.deepEqual(ringar.map(r => Number(r[1])), SEATS, 'ringarna P1–P7');
  for (const [, n, X, Y] of ringar) { const b = LIVE.betMarks[Number(n) - 1]; near(Number(X), b[0], 1e-4, `ring P${n} X`); near(Number(Y), bakat(b), 1e-4, `ring P${n} Y`); }
  assert.ok(Number(/fot_horn: \[\[(-?[\d.]+)/.exec(yaml)![1]) > 0.4, 'skon vid dealerns vänster, +X');
});

test('the editor\'s seat cameras (standarden/kameror.ts) stand behind their own bet mark: plats1 at the shoe\'s side', () => {
  const bets = STANDARD.insatser().map(b => b.at);
  for (const n of [1, 2, 3, 5, 6, 7]) {
    const p = platsensKamera(n).position;
    assert.equal(narmastIVinkel(p, bets) + 1, n, `plats${n}: kameran vid ${p.map(v => v.toFixed(2))}`);
  }
  for (let n = 2; n <= 7; n++) if (n !== 4 && n !== 5) assert.ok(platsensKamera(n).position[0] < platsensKamera(n - 1).position[0], `plats${n} till vänster om plats${n - 1} (dealerns)`);
  assert.ok(platsensKamera(1).position[0] > 0.3 && platsensKamera(7).position[0] < -0.3, 'plats1 vid skon, plats7 vid andra änden');
});
