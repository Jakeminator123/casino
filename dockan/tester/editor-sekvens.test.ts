// Skyddar: kontraktet mellan de lyfta rörelserna (dockan/rorelser/lyft-*.json) och dockans editor
// (dockan/editor/rorelse.ts) där rörelser möts. En sekvens går bara ihop där en rörelse slutar i det ankare nästa
// börjar i: vilan (A1), redo vid skon (A2.3) och handbytet (A2M, ett per källa, så två halvor av en giv paras bara inom
// samma källa). Saknas vägen till skon eller hem sätts den enda som passar in; annars stannar det med ett fel. Och bilden
// editorn ritar (rorelse.ts bilden, som editor.ts stall ritar) har nästa kort i skon där standarden har kortet i skon,
// aldrig där ett klipps första ruta har kortet (ett klipp ur handbytet har det i handen, 342 mm därifrån), och inga två
// ritade kort skär genom varandra, genom varje lyft rörelse och dockornas hela sekvenser (det dragna kortet går framför
// nästa kort i skon, dockan/verktyg/lyft-till-docka.ts).
//   node --test dockan/tester/editor-sekvens.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {liveShoeCard} from '../../standarden/table-live.ts';
import {CARD} from '../../standarden/space.ts';
import {ankaret, bilden, ensam, kortetISkon, langd, sekvens, type Card, type Foljd, type Motion, type Namngiven} from '../editor/rorelse.ts';
import {helaSekvensen, rorelseFor, type Samling} from '../editor/dockval.ts';
import {handelserAv, ordna} from '../editor/ordnare.ts';

const DATA = new URL('../rorelser/', import.meta.url);
const lyft = (namn: string): Namngiven => ({namn, rorelse: JSON.parse(readFileSync(new URL(`${namn}.json`, DATA), 'utf8')) as Motion});
/** Grunddockans rörelser (lyft-grund-<del>; de ur Danilos givar och väntor slutar på -danilo). */
const grund = (...delar: string[]) => delar.map(x => lyft(`lyft-grund-${x}`));
const mm = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000;
const FINNS = new Set(readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));

test('the editor\'s picture of a part clip that starts in the handover has the next card where the standard has the shoe card, not at its own first frame', () => {
  const m = lyft('lyft-grund-bytet-p4-danilo').rorelse, b = bilden(ensam(m, 4), 0), sko = liveShoeCard().centre;
  assert.equal(ankaret(m, 'borjan').namn, 'A2M');
  assert.ok(mm(b.frame.card.c, sko) > 300, `klippets första kort ligger ${mm(b.frame.card.c, sko).toFixed(0)} mm från skon`);
  assert.ok(b.nasta, 'nästa kort står i skon medan rörelsens kort är i handen');
  assert.ok(mm(b.nasta.c, sko) < 1e-6, 'nästa kort står där standarden har kortet i skon');
});

test('every lifted motion that starts or ends at rest or ready at the shoe has its card where the standard has the shoe card', () => {
  const sko = kortetISkon(), dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lyfta = [...FINNS].filter(n => n.startsWith('lyft-')).map(lyft);
  assert.ok(lyfta.length > 50, 'de lyfta rörelserna finns');
  for (const {namn, rorelse: m} of lyfta) for (const [vid, kort] of [['borjan', m.frames[0].card], ['slut', m.frames[m.frames.length - 1].card]] as const) {
    const ankare = ankaret(m, vid).namn; if (ankare !== 'A1' && (ankare !== 'A2.3' || (vid === 'slut' && m.to))) continue; // (en giv slutar med sitt kort på platsen)
    assert.ok(mm(kort.c, sko.c) < 1, `${namn} ${vid} (${ankare}): kortet ligger ${mm(kort.c, sko.c).toFixed(2)} mm från standardens kort i skon`);
    assert.ok(Math.abs(dot(kort.l, sko.l)) > 0.999 && dot(kort.n, sko.n) > 0.999, `${namn} ${vid}: samma långsida och samma framsida som standardens kort`);
  }
});

/**
 * Två ritade kort i varandra, mätt på korten själva och inte med editorns regel för nästa kort: punkter över hela det ena
 * kortets yta (7 x 9) sedda från det andra. Ligger några av dem innanför det andra kortets yta på båda sidor om dess plan
 * skär korten genom varandra; ligger någon närmare planet än kortets tjocklek ligger de i varandra: ett kort ritas som två
 * ytor en tjocklek isär (scen.ts), så ett kort som ligger på ett annat har mitten en tjocklek över dess, och närmare än så
 * går ytorna i varandra (dockan/verktyg/lyft-till-docka.ts kortetsHojd lägger det en tjocklek och lite luft över).
 */
function iVarandra(a: Card, b: Card): boolean {
  if (mm(a.c, b.c) > Math.hypot(CARD.width, CARD.height) * 1000) return false;
  const v = (p: number[], q: number[]) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const enhet = (p: number[]) => { const l = Math.hypot(p[0], p[1], p[2]); return p.map(x => x / l); }, kryss = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const axlar = (k: Card) => { const l = enhet(k.l), n = enhet(k.n); return {c: k.c, x: kryss(n, l), l, n}; }; // (som scen.ts kortLage: x tvärs, l längs långsidan, n ut ur framsidan)
  const sett = (p: Card, q: Card) => { const P = axlar(p), Q = axlar(q), d: number[] = [];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const u = (i / 6 - 0.5) * CARD.width, w = (j / 8 - 0.5) * CARD.height, r = v(P.c.map((c, k) => c + P.x[k] * u + P.l[k] * w), Q.c);
      if (Math.abs(dot(r, Q.x)) <= CARD.width / 2 && Math.abs(dot(r, Q.l)) <= CARD.height / 2) d.push(dot(r, Q.n)); }
    return d.length > 0 && (Math.min(...d) < 0 && Math.max(...d) > 0 || Math.min(...d.map(Math.abs)) < CARD.thickness); };
  return sett(a, b) || sett(b, a);
}
test('at 240 pictures a second, through every lifted motion and every doll\'s whole sequence, no two drawn cards cut through or lie in each other, and the shoe is never empty', () => {
  const sko = liveShoeCard().centre, samlingen = (docka: string) => FINNS.has(`samling-${docka}`) ? JSON.parse(readFileSync(new URL(`samling-${docka}.json`, DATA), 'utf8')) as Samling : null;
  const hela = (docka: string) => { const s = samlingen(docka); return sekvens(helaSekvensen(FINNS, docka, s).map(x => lyft(`lyft-${docka}-${x}`)), ['till-skon', 'hem'].map(x => rorelseFor(docka, x, s)).map(lyft)); };
  // (varje docka som har lyfta rörelser i dockan/rorelser, vilka dockor editorn än visar)
  const lyfta = [...FINNS].filter(n => n.startsWith('lyft-')).sort(), dockor = [...new Set(lyfta.map(n => n.split('-')[1]))];
  const fall: [string, Foljd][] = [
    ...lyfta.map(n => [n, ensam(lyft(n).rorelse, 4)] as [string, Foljd]),
    ['båda halvorna hos Danilo', sekvens([lyft('lyft-grund-till-bytet-danilo'), lyft('lyft-grund-bytet-p4-danilo')])],
    ['med insatta vägar', sekvens(grund('vantan-danilo-1', 'p1-danilo', 'p4-danilo', 'p6-danilo', 'vantan-danilo-2'), grund('till-skon', 'hem'))],
    ...dockor.map(d => [`hela sekvensen, ${d}`, hela(d)] as [string, Foljd]),
    // (ordnade rundor, dockan/editor/ordnare.ts, med svansarna emellan och de lagda korten kvar: ett kort till varje plats, och
    // två kort till plats 4 och 6, där det andra läggs över det första och ligger på det. I rörelsernas egna rutor håller sig
    // kort 2–7 över korten under (dockan/tester/kort-pa-kort.test.ts), men editorn blandar två rutor med kortets mitt rakt
    // emellan och dess axlar för sig (rorelse.ts rutaVid), så att kortets nedre kant går upp till en halv millimeter lägre
    // mellan de två rutor där det faller plant (kort 1 lika mycket in i filten). Därför prövas inga fler rundor här än: två
    // kort till plats 1, 2 eller 3 kommer då närmare kort 1 än kortets tjocklek i några bilder (4, 3 och 6 av omkring 2 400;
    // till plats 4, 5, 6 och 7 i ingen), sju kort till plats 1–5 likaså, och skon till bytet, som är samma för alla platser,
    // går under plats 2:s och 3:s kort 5–7 när de ligger där (dockan/README.md).)
    ...dockor.filter(d => samlingen(d)).flatMap(d => ['vila,1,2,3,4,5,6,7,vila', 'vila,4,6,4,6,vila'].map(r => [`en ordnad runda ${r}, ${d}`, sekvens(ordna(handelserAv(r).handelser!, {docka: d, finns: FINNS, samling: samlingen(d)}).steg.map(s => lyft(s.rorelse)))] as [string, Foljd])),
  ];
  for (const [vad, f] of fall) {
    for (let i = 0, n = Math.round(langd(f) * 240); i <= n; i++) {
      const t = i / 240, b = bilden(f, t), kort = [b.frame.card, ...(b.nasta ? [b.nasta] : []), ...b.lagda];
      // (skon är aldrig tom: ett ritat kort står i dess mynning, inom 3 cm från standardens kort i skon)
      assert.ok(kort.some(k => mm(k.c, sko) < 30), `${vad}, ${t.toFixed(3)} s: skon är tom`);
      // (vilken rörelse som spelas, och dess egen ruta: i en sekvens rörelsen vars del tiden står i)
      const hittad = f.delar.findIndex(d => t < d.till - 1e-9), del = !f.sekvens ? 0 : hittad < 0 ? f.delar.length - 1 : hittad, rorelse = f.sekvens ? f.sekvens.rorelser[del] : vad, ruta = Math.floor(t * f.fps + 1e-9) - Math.round(f.delar[del].fran * f.fps);
      for (let x = 0; x < kort.length; x++) for (let y = x + 1; y < kort.length; y++) assert.ok(!iVarandra(kort[x], kort[y]), `${vad}, ${t.toFixed(3)} s (${rorelse}, ruta ${ruta}): två kort i varandra`);
    }
  }
});

test('a sequence without the way to the shoe and home is not accepted silently: the one way that fits is put in and named', () => {
  const utan = grund('vantan-danilo-1', 'p1-danilo', 'p4-danilo', 'p6-danilo', 'vantan-danilo-2');
  assert.throws(() => sekvens(utan), (e: Error) => /lyft-grund-vantan-danilo-1 slutar i vilan \(A1\), men lyft-grund-p1-danilo börjar i redo vid skon \(A2\.3\)/.test(e.message), 'utan vägar att sätta in stannar det');
  const f = sekvens(utan, grund('till-skon', 'hem'));
  assert.deepEqual(f.sekvens!.rorelser, ['vantan-danilo-1', 'till-skon', 'p1-danilo', 'p4-danilo', 'p6-danilo', 'hem', 'vantan-danilo-2'].map(x => `lyft-grund-${x}`));
  assert.deepEqual(f.sekvens!.broar, [{namn: 'lyft-grund-till-skon', efter: 'lyft-grund-vantan-danilo-1', fore: 'lyft-grund-p1-danilo'}, {namn: 'lyft-grund-hem', efter: 'lyft-grund-p6-danilo', fore: 'lyft-grund-vantan-danilo-2'}]);
  assert.ok(f.delar.filter(d => d.namn.endsWith('(insatt)')).length === 2, 'de insatta vägarna säger det i delens namn');
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0, 0, 0, 0, 0, 0]);
});

test('the same sequence with the way to the shoe and home written out joins with 0 mm, and nothing is put in', () => {
  const f = sekvens(grund('vantan-danilo-1', 'till-skon', 'p1-danilo', 'p4-danilo', 'p6-danilo', 'hem', 'vantan-danilo-2'), grund('till-skon', 'hem'));
  assert.deepEqual(f.sekvens!.broar, []);
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0, 0, 0, 0, 0, 0]);
  // (korten: ett lagt per giv, och ett nytt kort i skon i rörelsen efter varje giv; inte där kortet redan står i skon)
  assert.equal(f.sekvens!.lagda.length, 3);
  assert.equal(f.sekvens!.borjar.length, 3, 'ett nytt kort i skon efter var och en av de tre givarna');
});

test('two halves of a deal meet in the handover only within the same source: Danilo to Frasse is refused, with both named', () => {
  const broar = [lyft('lyft-grund-till-skon'), lyft('lyft-grund-hem')];
  assert.throws(() => sekvens([lyft('lyft-grund-till-bytet-danilo'), lyft('lyft-grund-bytet-p4-frasse')], broar),
    (e: Error) => /lyft-grund-till-bytet-danilo slutar i handbytet \(A2M\) hos Danilo, men lyft-grund-bytet-p4-frasse börjar i handbytet \(A2M\) hos Frasse/.test(e.message) && /samma källa/.test(e.message));
  const f = sekvens([lyft('lyft-grund-till-bytet-danilo'), lyft('lyft-grund-bytet-p4-danilo')], broar);
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0], 'samma källa möts i handbytet');
  assert.deepEqual(f.sekvens!.borjar, [], 'kortet är i handen i handbytet: det hoppar inte till skon');
});
