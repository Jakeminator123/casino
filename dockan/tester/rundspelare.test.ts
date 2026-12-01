import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {byggRundprov, EXEMPELRUNDA} from '../editor/rundprov.ts';
import {klippVid, rundklipp} from '../editor/rundspelare.ts';
import {bilden, sekvens, takt, type Motion} from '../editor/rorelse.ts';
import type {Samling} from '../editor/dockval.ts';

test('Dockans rundspelare visar klippta ankare och rätt kort vid hopp och ändrad takt', () => {
  const mapp = new URL('../rorelser/', import.meta.url);
  const las = (namn: string) => JSON.parse(readFileSync(new URL(namn + '.json', mapp), 'utf8'));
  const finns = new Set(readdirSync(mapp).map(n => n.replace(/\.json$/, '')));
  const plan = byggRundprov(EXEMPELRUNDA, 'vanlig', 'viktor', las('samling-viktor') as Samling, finns);
  const rorelser = plan.flatMap(d => d.filer.map(namn => ({namn, rorelse: las(namn) as Motion})));
  const foljd = sekvens(rorelser), klipp = rundklipp(plan, foljd, rorelser);
  const klippt = foljd.sekvens!.klipp.findIndex(ruta => ruta !== null);
  assert.ok(klippt >= 0);
  assert.equal(klipp[klippt].till, rorelser[klippt + 1].rorelse.ankare!.borjan);
  assert.throws(() => rundklipp(plan.slice(1), foljd, rorelser), /ordning/);
  for (const tempo of [takt(foljd), takt(foljd, [2, 0.75])]) {
    for (const [i, del] of tempo.delar.entries()) {
      assert.equal(klippVid(tempo.delar, del.fran), i);
      assert.equal(klippVid(tempo.delar, del.till - 1 / 240), i);
      assert.ok(Math.abs(tempo.grund(del.fran) - foljd.delar[i].fran) < 1e-8);
    }
    assert.equal(klippVid(tempo.delar, tempo.langd), klipp.length - 1);
    const insamling = klipp.findIndex(k => plan[k.grupp].namn === 'Samla till slasken');
    const bord = (t: number) => bilden(foljd, tempo.grund(t), [], undefined, undefined, tempo);
    assert.equal(bord(tempo.langd).frame.bord?.find(b => b.plats === 'lada')?.antal, 9);
    const skarv = bord(tempo.delar[insamling].fran);
    const kortVidSkarven = [...skarv.lagda, skarv.frame.card];
    const ruta = Math.round(foljd.delar[insamling].fran * foljd.fps) + 1;
    const utdelade = foljd.sekvens!.lagda.filter(k => k.tillRuta === ruta);
    assert.equal(utdelade.length, 9);
    assert.equal(kortVidSkarven.length, 9);
    for (const k of utdelade) assert.ok(kortVidSkarven.some(c => Math.hypot(...c.c.map((q, i) => q - k.kort.c[i])) < 0.0001));
    assert.equal(bord(0).lagda.length, 0);
  }
});
