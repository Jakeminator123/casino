// Skyddar: kortet ligger på korten det täcker (dockan/verktyg/lyft-till-docka.ts kortetsHojd och kortOver). Radens senare
// kort läggs delvis över de tidigare, och andra kortet låg förut i samma plan som det första, så att de ritade korten gick i
// varandra. Här prövas varje rörelse som lägger kort 2–7 på en plats, hos varje docka och från varje källa, ruta för ruta
// mot varje kort som kan ligga under det (sista rutan i varje källas giv till radens tidigare kort): de skär aldrig genom
// varandra och kommer aldrig närmare än kortets tjocklek, och när kortet har lagts ligger det plant en tjocklek och lite luft
// över det högsta av korten det täcker. Läser bara rörelsefilerna i dockan/rorelser/.
//   node --test dockan/tester/kort-pa-kort.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {CARD} from '../../standarden/space.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import {DATA, KORT_PA_KORT, kortetsHojd, tacker, type Frame} from '../verktyg/lyft-till-docka.ts';

type Kort = Frame['card'];
type Rorelse = {frames: Frame[]; rests?: number; to?: string[]; lagt?: {card: Kort}};
const FINNS = new Set(readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));
const las = (namn: string): Rorelse => JSON.parse(readFileSync(path.join(DATA, `${namn}.json`), 'utf8')) as Rorelse;
const KALLOR = ['danilo', 'frasse'], T = CARD.thickness, W = CARD.width, H = CARD.height;
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const enhet = (p: number[]) => { const l = Math.hypot(p[0], p[1], p[2]); return p.map(x => x / l); }, kryss = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
/** Kort p:s punkter (7 x 9 över ytan) sedda från kort q: avståndet längs q:s normal för dem som är innanför q:s yta (som editor-sekvens.test.ts iVarandra). */
function sett(p: Kort, q: Kort): number[] {
  const ax = (k: Kort) => { const l = enhet(k.l), n = enhet(k.n); return {c: k.c, x: kryss(n, l), l, n}; }, P = ax(p), Q = ax(q), d: number[] = [];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const u = (i / 6 - 0.5) * W, w = (j / 8 - 0.5) * H, r = sub(P.c.map((c, k) => c + P.x[k] * u + P.l[k] * w), Q.c);
    if (Math.abs(dot(r, Q.x)) <= W / 2 && Math.abs(dot(r, Q.l)) <= H / 2) d.push(dot(r, Q.n)); }
  return d;
}
/** Hur två kort står mot varandra: null om de inte delar yta, annars om de skär genom varandra och det minsta avståndet mellan dem (meter). */
function mot(a: Kort, b: Kort) {
  const ab = sett(a, b), ba = sett(b, a); if (!ab.length && !ba.length) return null;
  const skar = (d: number[]) => d.length > 0 && Math.min(...d) < 0 && Math.max(...d) > 0;
  return {skar: skar(ab) || skar(ba), narmast: Math.min(...[...ab, ...ba].map(Math.abs))};
}
/** Rörelsen som lägger kortplatsen P<n>.C<k> från källan: hela given för kort 1 och 2, givens andra halva för kort 3–7. */
const givTill = (docka: string, n: number, k: number, kalla: string) => k === 1 ? `lyft-${docka}-p${n}-${kalla}` : k === 2 ? `lyft-${docka}-p${n}c2-${kalla}` : `lyft-${docka}-bytet-p${n}c${k}-${kalla}`;
/** Varje kort som kan ligga på radens kortplatser före kort m: sista rutan i varje källas giv dit. */
const liggande = (docka: string, n: number, m: number) => Array.from({length: m - 1}, (_, i) => i + 1).flatMap(k => KALLOR.map(s => givTill(docka, n, k, s)).filter(x => FINNS.has(x)).map(x => ({namn: x, kort: las(x).frames.at(-1)!.card})));
const DOCKOR = Object.keys(LIVE_DOLLS).filter(d => FINNS.has(`samling-${d}`));

test('kort 2–7 går aldrig i korten som redan ligger på platsen: inte genom dem och aldrig närmare än kortets tjocklek, i någon ruta', () => {
  let provade = 0;
  for (const docka of DOCKOR) for (let n = 1; n <= 7; n++) for (let m = 2; m <= 7; m++) {
    const under = liggande(docka, n, m), rorelser = KALLOR.flatMap(s => m === 2 ? [`lyft-${docka}-p${n}c2-${s}`, `lyft-${docka}-bytet-p${n}c2-${s}`, `lyft-${docka}-hem-till-skon-p${n}c2-${s}`] : [`lyft-${docka}-bytet-p${n}c${m}-${s}`]).filter(x => FINNS.has(x));
    for (const r of rorelser) { provade++; las(r).frames.forEach((f, t) => { for (const u of under) { const x = mot(f.card, u.kort); if (!x) continue;
      assert.ok(!x.skar, `${r} ruta ${t}: kortet skär genom ${u.namn}s kort`);
      assert.ok(x.narmast >= T, `${r} ruta ${t}: kortet ${(x.narmast * 1000).toFixed(2)} mm från ${u.namn}s kort, närmare än kortets tjocklek`); } }); }
    // (svansen direkt till nästa kort bär nästa kort; det givna ligger kvar i fältet lagt, mot korten under det)
    if (m === 2) for (const s of KALLOR) { const r = `lyft-${docka}-hem-till-bytet-p${n}c2-${s}`; if (!FINNS.has(r)) continue; const lagt = las(r).lagt!.card;
      for (const u of under) { const x = mot(lagt, u.kort); if (x) assert.ok(!x.skar && x.narmast >= T, `${r}: det lagda kortet ligger i ${u.namn}s kort`); } }
  }
  assert.ok(DOCKOR.length > 0 && provade >= DOCKOR.length * 7 * 6, `rörelserna med kort 2–7 finns, minst en per kort och plats (${provade})`);
});

test('när kortet har lagts ligger det plant på korten det täcker, en tjocklek och lite luft över det högsta, och kort 1 på filten', () => {
  // (regeln: kort 1 på filten, och i standardens rader täcker varje kort kortet före)
  for (let n = 1; n <= 7; n++) { assert.equal(kortetsHojd(`P${n}.C1`), T / 2, `P${n}.C1 ligger på filten`);
    for (let m = 2; m <= 7; m++) { const id = `P${n}.C${m}`; assert.ok(tacker(id).includes(`P${n}.C${m - 1}`), `${id} täcker kortet före`);
      assert.ok(Math.abs(kortetsHojd(id) - (T / 2 + (m - 1) * KORT_PA_KORT)) < 1e-9, `${id}: mitten ${(kortetsHojd(id) * 1000).toFixed(2)} mm över filten`); } }
  assert.ok(KORT_PA_KORT >= T + 0.0001, 'luften räcker för filernas avrundning till 0,1 mm');
  // (i filerna: sista rutans kort plant, på den höjden inom filernas avrundning)
  for (const docka of DOCKOR) for (let n = 1; n <= 7; n++) for (let m = 1; m <= 7; m++) for (const s of KALLOR) { const r = givTill(docka, n, m, s); if (!FINNS.has(r)) continue;
    const k = las(r).frames.at(-1)!.card, id = `P${n}.C${m}`;
    assert.ok(Math.abs(k.n[1]) > 0.9998, `${r}: kortet ligger plant`);
    assert.ok(Math.abs(k.c[1] - kortetsHojd(id)) <= 0.00005 + 1e-9, `${r}: kortets mitt ${(k.c[1] * 1000).toFixed(2)} mm över filten, ska vara ${(kortetsHojd(id) * 1000).toFixed(2)}`); }
});
