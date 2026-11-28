// Skyddar: kontraktet mellan de lyfta rörelserna (dealer3d/data/lyft-*.json) och dockans editor
// (standarddocka/editor/rorelse.ts) där rörelser möts. En sekvens går bara ihop där en rörelse slutar i det ankare nästa
// börjar i: vilan (A1), redo vid skon (A2.3) och handbytet (A2M, ett per källa, så två halvor av en giv paras bara inom
// samma källa). Saknas vägen till skon eller hem sätts den enda som passar in; annars stannar det med ett fel. Och nästa
// kort i skon står där standarden har kortet i skon, aldrig där ett klipps första ruta har kortet (ett klipp ur
// handbytet har det i handen, 342 mm därifrån).
//   node --test tools/editor-sekvens.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {liveShoeCard} from '../src/table-live.ts';
import {ankaret, ensam, kortetISkon, nastaKortet, sekvens, type Motion, type Namngiven} from '../../standarddocka/editor/rorelse.ts';

const DATA = new URL('../dealer3d/data/', import.meta.url);
const lyft = (namn: string): Namngiven => ({namn, rorelse: JSON.parse(readFileSync(new URL(`${namn}.json`, DATA), 'utf8')) as Motion});
const danilo = (...delar: string[]) => delar.map(x => lyft(`lyft-danilo-${x}`));
const mm = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000;

test('a part clip that starts in the handover gives the next card the shoe position of the standard, not its own first frame', () => {
  const f = ensam(lyft('lyft-danilo-bytet-p4').rorelse, 4), forsta = f.frames[0].card, sko = liveShoeCard().centre;
  assert.equal(ankaret(lyft('lyft-danilo-bytet-p4').rorelse, 'borjan').namn, 'A2M');
  assert.ok(mm(forsta.c, sko) > 300, `klippets första kort ligger ${mm(forsta.c, sko).toFixed(0)} mm från skon`);
  const nasta = nastaKortet(forsta);
  assert.ok(nasta, 'nästa kort står i skon medan rörelsens kort är i handen');
  assert.ok(mm(nasta.c, sko) < 1e-6, 'nästa kort står där standarden har kortet i skon');
});

test('the shoe card of the standard is the card in the anchor at the shoe, where every deal starts, so the shoe never shows two cards', () => {
  const kort = ensam(lyft('lyft-danilo-p4').rorelse, 4).frames[0].card, sko = kortetISkon();
  assert.ok(mm(kort.c, sko.c) < 1, `kortet i A2.3 ligger ${mm(kort.c, sko.c).toFixed(2)} mm från standardens kort i skon`);
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  assert.ok(Math.abs(dot(kort.l, sko.l)) > 0.999 && dot(kort.n, sko.n) > 0.999, 'samma långsida och samma framsida');
  assert.equal(nastaKortet(kort), null, 'när rörelsens kort står i skon ritas inget till');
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
