// Skyddar: kontraktet mellan de lyfta rörelserna (dealer3d/data/lyft-*.json) och dockans editor
// (standarddocka/editor/rorelse.ts) där rörelser möts. En sekvens går bara ihop där en rörelse slutar i det ankare nästa
// börjar i: vilan (A1), redo vid skon (A2.3) och handbytet (A2M, ett per källa, så två halvor av en giv paras bara inom
// samma källa). Saknas vägen till skon eller hem sätts den enda som passar in; annars stannar det med ett fel. Och bilden
// editorn ritar (rorelse.ts bilden, som editor.ts stall ritar) har nästa kort i skon där standarden har kortet i skon,
// aldrig där ett klipps första ruta har kortet (ett klipp ur handbytet har det i handen, 342 mm därifrån), genom hela givar,
// båda halvorna, väntor, insatta vägar och hela sekvenser.
//   node --test tools/editor-sekvens.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {liveShoeCard} from '../src/table-live.ts';
import {ankaret, bilden, ensam, kortetISkon, langd, sekvens, type Foljd, type Motion, type Namngiven} from '../../standarddocka/editor/rorelse.ts';
import {dockorna, helaSekvensen, rorelseFor, type Samling} from '../../standarddocka/editor/dockval.ts';

const DATA = new URL('../dealer3d/data/', import.meta.url);
const lyft = (namn: string): Namngiven => ({namn, rorelse: JSON.parse(readFileSync(new URL(`${namn}.json`, DATA), 'utf8')) as Motion});
const danilo = (...delar: string[]) => delar.map(x => lyft(`lyft-danilo-${x}`));
const mm = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000;
const FINNS = new Set(readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));

test('the editor\'s picture of a part clip that starts in the handover has the next card where the standard has the shoe card, not at its own first frame', () => {
  const m = lyft('lyft-danilo-bytet-p4').rorelse, b = bilden(ensam(m, 4), 0), sko = liveShoeCard().centre;
  assert.equal(ankaret(m, 'borjan').namn, 'A2M');
  assert.ok(mm(b.frame.card.c, sko) > 300, `klippets första kort ligger ${mm(b.frame.card.c, sko).toFixed(0)} mm från skon`);
  assert.ok(b.nasta, 'nästa kort står i skon medan rörelsens kort är i handen');
  assert.ok(mm(b.nasta.c, sko) < 1e-6, 'nästa kort står där standarden har kortet i skon');
});

test('every lifted motion that starts or ends at rest or ready at the shoe has its card where the standard has the shoe card', () => {
  const sko = kortetISkon(), dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lyfta = [...FINNS].filter(n => n.startsWith('lyft-')).map(lyft);
  assert.ok(lyfta.length > 100, 'de lyfta rörelserna finns');
  for (const {namn, rorelse: m} of lyfta) for (const [vid, kort] of [['borjan', m.frames[0].card], ['slut', m.frames[m.frames.length - 1].card]] as const) {
    const ankare = ankaret(m, vid).namn; if (ankare !== 'A1' && (ankare !== 'A2.3' || (vid === 'slut' && m.to))) continue; // (en giv slutar med sitt kort på platsen)
    assert.ok(mm(kort.c, sko.c) < 1, `${namn} ${vid} (${ankare}): kortet ligger ${mm(kort.c, sko.c).toFixed(2)} mm från standardens kort i skon`);
    assert.ok(Math.abs(dot(kort.l, sko.l)) > 0.999 && dot(kort.n, sko.n) > 0.999, `${namn} ${vid}: samma långsida och samma framsida som standardens kort`);
  }
});

test('at 240 pictures a second through whole deals, both halves, waits, inserted ways and whole sequences, the shoe shows one card, always the standard\'s, and no card is drawn twice', () => {
  const sko = kortetISkon(), samling = JSON.parse(readFileSync(new URL('samling-grund.json', DATA), 'utf8')) as Samling;
  const hela = (docka: string) => { const s = docka === 'grund' ? samling : null; return sekvens(helaSekvensen(FINNS, docka, s).map(x => lyft(`lyft-${docka}-${x}`)), ['till-skon', 'hem'].map(x => rorelseFor(docka, x, s)).map(lyft)); };
  const fall: [string, Foljd][] = [
    ...['lyft-danilo-p4', 'lyft-danilo-p7c2', 'lyft-frasse-p1', 'lyft-grund-p5-frasse', 'lyft-danilo-till-bytet', 'lyft-danilo-bytet-p4', 'lyft-grund-bytet-p3-frasse', 'lyft-danilo-vantan-1', 'lyft-grund-vantan-frasse-1']
      .map(n => [n, ensam(lyft(n).rorelse, 4)] as [string, Foljd]),
    ['båda halvorna hos Danilo', sekvens([lyft('lyft-grund-till-bytet-danilo'), lyft('lyft-grund-bytet-p4-danilo')])],
    ['med insatta vägar', sekvens(danilo('vantan-1', 'p7', 'p4', 'p2', 'vantan-2'), danilo('till-skon', 'hem'))],
    ...dockorna().map(d => [`hela sekvensen, ${d}`, hela(d)] as [string, Foljd]),
  ];
  for (const [vad, f] of fall) {
    for (let i = 0, n = Math.round(langd(f) * 240); i <= n; i++) {
      const t = i / 240, b = bilden(f, t), iSkon = mm(b.frame.card.c, sko.c) <= 2;
      assert.equal(Number(iSkon) + Number(!!b.nasta), 1, `${vad}, ${t.toFixed(3)} s: skon visar ett kort`);
      if (b.nasta) assert.ok(mm(b.nasta.c, sko.c) < 1e-6, `${vad}, ${t.toFixed(3)} s: nästa kort står där standarden har kortet i skon`);
      const kort = [b.frame.card, ...b.lagda];
      for (const k of b.lagda) assert.ok(mm(k.c, sko.c) > 2, `${vad}, ${t.toFixed(3)} s: ett lagt kort ligger i skon`);
      for (let x = 0; x < kort.length; x++) for (let y = x + 1; y < kort.length; y++) assert.ok(mm(kort[x].c, kort[y].c) > 2, `${vad}, ${t.toFixed(3)} s: två kort på samma ställe`);
    }
  }
});

test('a sequence without the way to the shoe and home is not accepted silently: the one way that fits is put in and named', () => {
  const utan = danilo('vantan-1', 'p7', 'p4', 'p2', 'vantan-2');
  assert.throws(() => sekvens(utan), (e: Error) => /lyft-danilo-vantan-1 slutar i vilan \(A1\), men lyft-danilo-p7 börjar i redo vid skon \(A2\.3\)/.test(e.message), 'utan vägar att sätta in stannar det');
  const f = sekvens(utan, danilo('till-skon', 'hem'));
  assert.deepEqual(f.sekvens!.rorelser, ['vantan-1', 'till-skon', 'p7', 'p4', 'p2', 'hem', 'vantan-2'].map(x => `lyft-danilo-${x}`));
  assert.deepEqual(f.sekvens!.broar, [{namn: 'lyft-danilo-till-skon', efter: 'lyft-danilo-vantan-1', fore: 'lyft-danilo-p7'}, {namn: 'lyft-danilo-hem', efter: 'lyft-danilo-p2', fore: 'lyft-danilo-vantan-2'}]);
  assert.ok(f.delar.filter(d => d.namn.endsWith('(insatt)')).length === 2, 'de insatta vägarna säger det i delens namn');
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0, 0, 0, 0, 0, 0]);
});

test('the same sequence with the way to the shoe and home written out joins with 0 mm, and nothing is put in', () => {
  const f = sekvens(danilo('vantan-1', 'till-skon', 'p7', 'p4', 'p2', 'hem', 'vantan-2'), danilo('till-skon', 'hem'));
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
