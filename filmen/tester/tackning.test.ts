// Skyddar: setet (filmen/tackning.ts), kontraktet mellan dockans rörelser och filmerna som beställs efter dem. Tagningarna
// för en ny person räknas ur grunddockans rörelser som de ligger i Git: varje tagning ska gå ihop i dockans egen sekvens,
// börja och sluta i ett filmankare, rymmas i en film och i fullmaktens gräns för ett anrop, och tillsammans filma varje
// rörelse spelet behöver. Bordet ska hålla genom tagningen: med korten som ett lager (förvalet) börjar vändningen sin
// tagning och ankarbilderna går in som högst åtta mellanbilder i ordning; med korten kvar (--kort-kvar) får en plats sina
// kort i stigande ordning. Stapeln med marker går ut och in i följd.
// Går testet rött efter att rörelserna har byggts om är det setet som inte längre går att filma, inte testet som är fel.
//   node --test filmen/tester/tackning.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import path from 'node:path';
import {promisify} from 'node:util';

const rot = path.resolve(import.meta.dirname, '../..');
type Steg = {namn: string; slag: string; lagger: string | null};
type Tagning = {nr: number; del: string; fran: string; till: string; steg: Steg[]; sekunder: number; betaldaSekunder: number; krediter: number | null; fel: string | null; nya: number; forstaBild: {ankare: string; palagt: string | null}; sistaBild: {ankare: string; palagt: string | null}; ankarpass: number; mellanbilder: {efterSteg: number; sekunder: number; ankare: string; vad: string}[]};
type Svar = {docka: string; franNoll: boolean; filmankare: string[]; tak: number; spelet: {steg: number; rorelser: number}; tagningar: Tagning[]; onadda: string[];
  ankarbilder: {iFilmankare: {ankare: string; finns: string[]}[]; forGivar: {ankare: string}[]; saknas: string[]}; pris: {sekunder: number; krediter: number | null; krediterPerSekund: number | null; perAnropUtanJa: number | null; overGransen: number[]}};
const setet = async (...arg: string[]) => JSON.parse((await promisify(execFile)(process.execPath, ['filmen/tackning.ts', ...arg, '--json'], {cwd: rot, maxBuffer: 1 << 26})).stdout) as Svar;
/** Setet för en person som ingen har än, räknat en gång för alla testerna. */
const nyPerson = setet('en-ny-person', 'plats4', '--fran-noll', '--docka', 'grund');

test('the set for a new person, from the grunddocka: every take holds together, and together they film all the game asks for', async () => {
  const s = await nyPerson;
  assert.equal(s.docka, 'grund');
  assert.ok(s.spelet.steg > 100 && s.tagningar.length > 5, 'the game\'s steps and the takes are read from the doll\'s motions');
  assert.deepEqual(s.onadda, [], 'every motion the game needs is reached from a film anchor and back');
  assert.deepEqual(s.tagningar.filter(t => t.fel).map(t => `${t.nr}: ${t.fel}`), [], 'every take goes together in the doll\'s own sequence');
  assert.equal(s.tagningar.reduce((n, t) => n + t.nya, 0), s.spelet.rorelser, 'each needed motion is filmed once');
  for (const t of s.tagningar) {
    assert.ok(s.filmankare.includes(t.fran) && s.filmankare.includes(t.till), `take ${t.nr} begins and ends in a film anchor`);
    assert.ok(t.sekunder <= s.tak + 1e-6 && t.betaldaSekunder <= 30, `take ${t.nr} fits in one film`);
  }
  // (taket sätts efter fullmaktens gräns för ett anrop, som bara han ändrar: ryms taket i den, ryms varje tagning)
  const {perAnropUtanJa: grans, krediterPerSekund: pris} = s.pris;
  if (grans !== null && pris !== null && s.tak * pris <= grans) assert.deepEqual(s.pris.overGransen, [], 'every take is within what an agent may place without his yes');
});

test('the cards as a layer (the default): the turn of the hole card starts its take, the chips go out and straight back, and at most eight anchor images go in on the way, in order', async () => {
  const s = await nyPerson;
  const standard = new Set([...s.ankarbilder.iFilmankare, ...s.ankarbilder.forGivar].map(b => b.ankare));
  let vandningar = 0;
  for (const t of s.tagningar) {
    t.steg.forEach((g, i) => { if (/-vand-eget$/.test(g.namn)) { vandningar++; assert.equal(i, 0, `take ${t.nr}: the hole card lies on the table from the take's first frame`); assert.equal(t.forstaBild.palagt, 'dealerns dolda kort'); } });
    t.steg.forEach((g, i) => { const ut = /-marker-(?:lyft-)?ut(-p[1-7])$/.exec(g.namn); if (ut) assert.match(t.steg[i + 1]?.namn ?? '', new RegExp(`-in${ut[1]}$`), `take ${t.nr}: the chips at ${ut[1]} come straight back`); });
    assert.ok(t.mellanbilder.length <= 8 && t.mellanbilder.length <= t.ankarpass, `take ${t.nr}: the film model takes at most eight middle images`);
    assert.deepEqual(t.mellanbilder.map(b => b.sekunder), t.mellanbilder.map(b => b.sekunder).sort((a, b) => a - b), `take ${t.nr}: the middle images come in the order the take passes them`);
    for (const b of t.mellanbilder) assert.ok(standard.has(b.ankare) && b.efterSteg < t.steg.length, `take ${t.nr}: ${b.ankare} is one of the standard images, inside the take`);
  }
  assert.equal(vandningar, 1);
  assert.ok(s.tagningar.some(t => t.mellanbilder.length > 0));
});

test('the cards left lying (--kort-kvar): a seat gets its cards in rising order, and the cards dealt are in the last image', async () => {
  const s = await setet('en-ny-person', 'plats4', '--fran-noll', '--docka', 'grund', '--kort-kvar');
  assert.deepEqual(s.onadda, []);
  assert.deepEqual(s.tagningar.filter(t => t.fel).map(t => `${t.nr}: ${t.fel}`), []);
  for (const t of s.tagningar) {
    const hogst = new Map<string, number>();
    for (const g of t.steg) {
      if (!g.lagger) continue;
      const [plats, kort] = g.lagger.split('.C');
      assert.ok(Number(kort) > (hogst.get(plats) ?? 0), `take ${t.nr}: ${g.lagger} is laid after a card that already lies there or above it`);
      hogst.set(plats, Number(kort));
    }
    if (t.del === 'grund' && hogst.size) assert.equal(t.sistaBild.palagt, 'korten som delades ut i tagningen');
    assert.deepEqual(t.mellanbilder, [], 'no anchor image fits a table with other cards on it');
  }
});

test('the standard anchor images: one with an empty table in every film anchor, and those a new variant of a deal goes through', async () => {
  const s = await nyPerson;
  assert.deepEqual(s.ankarbilder.iFilmankare.map(b => b.ankare), s.filmankare);
  assert.deepEqual(s.ankarbilder.forGivar.map(b => b.ankare).filter(a => a !== 'A2M'), ['A3P1C1', 'A3P2C1', 'A3P3C1', 'A3P4C1', 'A3P5C1', 'A3P6C1', 'A3P7C1', 'A3DC1']);
  assert.ok(s.ankarbilder.forGivar.some(b => b.ankare === 'A2M'), 'the hand change of each source in the set');
  assert.equal(s.ankarbilder.saknas.length, s.ankarbilder.iFilmankare.length + s.ankarbilder.forGivar.length, 'a new person has none of them');
});

test('another resolution than the clips there are is a class of its own: there nothing is filmed, and the whole set is proposed', async () => {
  const [i720, i1080] = await Promise.all([setet('viktor-berg', 'plats4'), setet('viktor-berg', 'plats4', '--upplosning', '1080p')]);
  assert.deepEqual([i720.franNoll, i1080.franNoll], [false, true]);
  assert.equal(i1080.tagningar.reduce((n, t) => n + t.nya, 0), i1080.spelet.rorelser, 'every motion the game needs, not only the gaps of the 720p clips');
  assert.ok(i720.tagningar.reduce((n, t) => n + t.nya, 0) < i1080.spelet.rorelser);
});

test('the gaps of a person with films (Viktor from camera 4): what is proposed holds together too', async () => {
  const s = await setet('viktor-berg', 'plats4');
  assert.equal(s.docka, 'viktor');
  assert.deepEqual(s.onadda, []);
  assert.deepEqual(s.tagningar.filter(t => t.fel).map(t => `${t.nr}: ${t.fel}`), []);
});
