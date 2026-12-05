// Skyddar: setet (filmen/tackning.ts), kontraktet mellan dockans rörelser och filmerna som beställs efter dem. Tagningarna
// för en ny person räknas ur grunddockans rörelser som de ligger i Git: varje tagning ska gå ihop i dockans egen sekvens,
// börja och sluta i ett filmankare, rymmas i en film och i fullmaktens gräns för ett anrop, och tillsammans filma varje
// rörelse spelet behöver. Bordet ska hålla genom tagningen: korten på en plats i stigande ordning, stapeln ut och in i följd.
// Går testet rött efter att rörelserna har byggts om är det setet som inte längre går att filma, inte testet som är fel.
//   node --test filmen/tester/tackning.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import path from 'node:path';
import {promisify} from 'node:util';

const rot = path.resolve(import.meta.dirname, '../..');
type Steg = {namn: string; slag: string; lagger: string | null};
type Tagning = {nr: number; del: string; fran: string; till: string; steg: Steg[]; sekunder: number; betaldaSekunder: number; krediter: number | null; fel: string | null; nya: number; sistaBild: {ankare: string; palagt: string | null}};
type Svar = {docka: string; filmankare: string[]; tak: number; spelet: {steg: number; rorelser: number}; tagningar: Tagning[]; onadda: string[];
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

test('the table holds through a take: a seat gets its cards in rising order, the chips go out and straight back, the cards dealt are in the last image', async () => {
  const s = await nyPerson;
  for (const t of s.tagningar) {
    const hogst = new Map<string, number>();
    for (const g of t.steg) {
      if (!g.lagger) continue;
      const [plats, kort] = g.lagger.split('.C');
      assert.ok(Number(kort) > (hogst.get(plats) ?? 0), `take ${t.nr}: ${g.lagger} is laid after a card that already lies there or above it`);
      hogst.set(plats, Number(kort));
    }
    t.steg.forEach((g, i) => { const ut = /-marker-(?:lyft-)?ut(-p[1-7])$/.exec(g.namn); if (ut) assert.match(t.steg[i + 1]?.namn ?? '', new RegExp(`-in${ut[1]}$`), `take ${t.nr}: the chips at ${ut[1]} come straight back`); });
    if (t.del === 'grund' && hogst.size) assert.equal(t.sistaBild.palagt, 'korten som delades ut i tagningen');
  }
});

test('the standard anchor images: one with an empty table in every film anchor, and those a new variant of a deal goes through', async () => {
  const s = await nyPerson;
  assert.deepEqual(s.ankarbilder.iFilmankare.map(b => b.ankare), s.filmankare);
  assert.deepEqual(s.ankarbilder.forGivar.map(b => b.ankare).filter(a => a !== 'A2M'), ['A3P1C1', 'A3P2C1', 'A3P3C1', 'A3P4C1', 'A3P5C1', 'A3P6C1', 'A3P7C1', 'A3DC1']);
  assert.ok(s.ankarbilder.forGivar.some(b => b.ankare === 'A2M'), 'the hand change of each source in the set');
  assert.equal(s.ankarbilder.saknas.length, s.ankarbilder.iFilmankare.length + s.ankarbilder.forGivar.length, 'a new person has none of them');
});

test('the gaps of a person with films (Viktor from camera 4): what is proposed holds together too', async () => {
  const s = await setet('viktor-berg', 'plats4');
  assert.equal(s.docka, 'viktor');
  assert.deepEqual(s.onadda, []);
  assert.deepEqual(s.tagningar.filter(t => t.fel).map(t => `${t.nr}: ${t.fel}`), []);
});
