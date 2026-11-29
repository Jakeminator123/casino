// Skyddar: regeln om platserna (rotens AGENTS.md: plats 0 är dealern, plats 1 är närmast skon vid dealerns vänster och
// platserna går medurs sett uppifrån till plats 7 vid hans höger) och stilnamnen (källorna heter danilo och frasse), i
// standarden (src/table-live.ts, src/standard.ts), i den mätta datan (live-bj/data) och i grunddockans rörelser
// (dealer3d/data). Varje prov jämför platser vars lägen skiljer 0,85 m mellan plats 1 och plats 7, så att en speglad eller
// halvt bytt numrering faller vid ytterplatserna och inte bara vid plats 4, som är densamma åt båda hållen.
//   node --test tools/platserna.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {STANDARD} from '../src/standard.ts';
import {LIVE, liveShoeCard} from '../src/table-live.ts';
import type {Vec3} from '../src/space.ts';

const LIVEBJ = new URL('../../live-bj/data/', import.meta.url), D3 = new URL('../dealer3d/data/', import.meta.url);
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
const STILAR = ['danilo', 'frasse'];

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
  for (const [stil, d] of Object.entries(LIVE.dealer.styles)) {
    for (const h of d.handsAtRest) {
      for (const [ord, grepp] of [[h.left, h.leftGrip], [h.right, h.rightGrip]] as const) {
        const m = /^plats (\d)$/.exec(ord); if (!m || !grepp) continue;
        assert.equal(narmastIVinkel(grepp, bets) + 1, Number(m[1]), `${stil}: ${ord} vid ${grepp}`); provade++;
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
  for (const stil of STILAR) {
    const ur = u.dealer[stil].hands_at_rest.places.map((p: {left_called: string; right_called: string}) => [p.left_called, p.right_called].map(s => s.replace(/^seat (\d)$/, 'plats $1')));
    const har = LIVE.dealer.styles[stil as keyof typeof LIVE.dealer.styles].handsAtRest.map(h => [h.left, h.right]);
    for (let i = 0; i < har.length; i++) for (let s = 0; s < 2; s++) if (/^plats \d$/.test(har[i][s])) assert.equal(har[i][s], ur[i][s], `${stil} vila ${i}`);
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
    assert.ok(STILAR.includes(l.style) && l.docka === l.style, `${fil}: stilen ${l.style}, dockan ${l.docka}`);
    assert.ok(fil.startsWith(`${l.style}-`), `${fil} börjar med stilen ${l.style}`);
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
  const stilar = Object.keys(LIVE.dealer.styles);
  let filer = 0;
  for (const fil of readdirSync(D3)) {
    const m = /^lyft-grund-(bytet-)?p(\d)(c2)?-([a-z]+)\.json$/.exec(fil); if (!m) continue;
    const r = las(D3, fil), id = `P${m[2]}.C${m[3] ? 2 : 1}`, k = r.made.kalla;
    assert.equal(r.to[0], id, `${fil}: to[0]`);
    assert.ok(stilar.includes(m[4]) && k.dealer === m[4], `${fil}: källan ${k.dealer}`);
    const kortet = r.frames[r.rests].card.c;
    assert.ok(golv(kortet, LIVE.cards[id].at) <= 0.011, `${fil}: kortet ${Math.round(golv(kortet, LIVE.cards[id].at) * 1000)} mm från ${id}`);
    if (k.akta) assert.equal(k.kortetIFilmen.kortplats, id, `${fil}: en äkta giv lades på sin egen kortplats i filmen`);
    else assert.ok(LIVE.cards[k.riktadFran], `${fil}: riktad om från ${k.riktadFran}`);
    assert.ok(existsSync(new URL(`../../../${k.lyft}`, D3)), `${fil}: lyftet ${k.lyft} finns`);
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
    assert.match(namn, new RegExp(`^lyft-grund-${korta(id)}-(${STILAR.join('|')})$`), `${id}: ${namn}`);
    assert.equal(las(D3, `${namn}.json`).to[0], id, `${namn}.json går till ${id}`);
    for (const v of k.varianter) {
      assert.equal(v.kortplats, id); assert.ok(STILAR.includes(v.kalla), v.kalla);
      assert.equal(v.hela, `lyft-grund-${korta(id)}-${v.kalla}`); assert.equal(v.bytet, `lyft-grund-bytet-${korta(id)}-${v.kalla}`);
      if (v.riktadFran) assert.ok(LIVE.cards[v.riktadFran], v.riktadFran);
    }
  }
  for (const v of ['vantan-1', 'vantan-2', 'till-skon', 'hem']) assert.ok(existsSync(new URL(`${s.forval[v]}.json`, D3)), `förvalet ${v}`);
  assert.deepEqual(s.kallor.map((k: {dealer: string}) => k.dealer), STILAR);
});

test('the style keys are the two real dealers, danilo and frasse, everywhere a style is a key, a field or part of a file name', () => {
  assert.deepEqual(Object.keys(LIVE.dealer.styles), STILAR);
  for (const [k, d] of Object.entries(LIVE.dealer.styles)) assert.equal(d.name, k);
  for (const k of STILAR) { const s = las(LIVEBJ, `stil-${k}.json`); assert.equal(s.style, k); assert.equal(s.docka, k); }
  for (const gammal of ['kameran', 'bordet']) {
    assert.ok(!existsSync(new URL(`stil-${gammal}.json`, LIVEBJ)), `stil-${gammal}.json`);
    for (const dir of ['lyft/', 'spar/']) assert.ok(!readdirSync(new URL(dir, LIVEBJ)).some(f => f.startsWith(`${gammal}-`)), `${dir}${gammal}-*`);
  }
  const u = las(LIVEBJ, 'uppsattning.json'); assert.deepEqual(Object.keys(u.dealer), STILAR);
  for (const k of STILAR) assert.equal(u.dealer[k].docka, k);
  const r = las(LIVEBJ, 'rorelser.json'); assert.deepEqual(Object.keys(r.styles), STILAR);
  for (const f of readdirSync(new URL('spar/', LIVEBJ))) { const s = las(new URL('spar/', LIVEBJ), f); assert.ok(STILAR.includes(s.stil) && f.startsWith(`${s.stil}-`), `spar/${f}`); }
  const seg = las(LIVEBJ, 'segment.json'); for (const d of Object.values(seg.dealrar) as {stil: string}[]) assert.ok(STILAR.includes(d.stil), d.stil);
  for (const fil of readdirSync(D3).filter(f => f.endsWith('.json'))) {
    const r = las(D3, fil);
    for (const v of [r.style, r.made?.kalla?.stil]) if (v !== undefined) assert.ok(STILAR.includes(v), `${fil}: stilen ${v}`);
  }
});
