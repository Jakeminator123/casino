import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CARD, dot, length, sub, unit, type Vec3} from '../../standarden/space.ts';
import {dollNamed} from '../kropp/doll.ts';
import {armIBalenAv, BALEN, iRullen} from '../verktyg/lyft/armen.ts';
import {behallKortensLagen} from '../editor/kortinsamling.ts';
import {bilden, ensam, langd, sekvens, type Bordssak, type Frame, type Motion} from '../editor/rorelse.ts';

const las = (namn: string) => JSON.parse(readFileSync(new URL('../rorelser/' + namn + '.json', import.meta.url), 'utf8'));
const lyft = (namn: string) => ({namn, rorelse: las(namn) as Motion});
const avstand = (a: number[], b: number[]) => length(sub(a as Vec3, b as Vec3));
const bunt = (f: Frame) => f.bord?.find(b => b.plats === 'hand' || b.plats === 'lada');
function fingertoppTillBunt(p: number[], b: Bordssak) {
  const [x, y, z] = sub(p as Vec3, b.c as Vec3), v = b.yaw ?? 0;
  return Math.hypot(Math.max(0, Math.abs(x * Math.cos(v) - z * Math.sin(v)) - CARD.width / 2),
    Math.max(0, Math.abs(x * Math.sin(v) + z * Math.cos(v)) - CARD.height / 2), Math.max(0, y - b.antal * CARD.thickness, -y));
}

test('en spelad giv lämnar D.C7 och P7.C7 stilla tills handen samlar vart och ett i sitt verkliga läge', () => {
  const samling = las('samling-grund'), p7 = samling.rader['P7.C7'];
  const inKort = lyft('lyft-grund-kort-in'), eget = lyft(samling.moment.find((m: {id: string; plats: string}) => m.id === 'GIV-EGET' && m.plats === 'D.C7').fil);
  const f = sekvens([eget, lyft(p7.tillBytet), lyft(p7.bytet), lyft(samling.vagar.hem), inKort]);
  const borjan = Math.round(f.delar.at(-1)!.fran * f.fps) + 1;
  const kvar = new Map(f.sekvens!.lagda.map(k => [k.plats, k.kort]));
  assert.deepEqual([...kvar.keys()], ['D.C7', 'P7.C7']);
  const insamlade: string[] = [];
  for (let i = borjan; i < f.frames.length; i++) {
    const bild = bilden(f, i / f.fps), b = bunt(bild.frame);
    assert.equal(bild.frame.bord?.reduce((n, k) => n + k.antal, 0), 2);
    for (const [plats, kort] of kvar) {
      const paFilt = bild.frame.bord?.find(k => k.plats === plats);
      if (paFilt) {
        assert.ok(avstand(paFilt.c, [kort.c[0], kort.c[1] - CARD.thickness / 2, kort.c[2]]) < 1e-8);
        assert.ok(Math.abs(paFilt.yaw! - Math.atan2(kort.l[0], kort.l[2])) < 1e-8);
      } else {
        assert.ok(b, String(plats));
        assert.ok(avstand(b.c, kort.c) <= CARD.thickness, String(plats));
        assert.ok(Math.min(...[...bild.frame.L.p, ...bild.frame.R.p].map(p => fingertoppTillBunt(p, b))) < 0.012, String(plats));
        const mellan = bilden(f, (i - 0.5) / f.fps).frame;
        const precisFore = mellan.bord!.find(k => k.plats === plats)!;
        assert.ok(avstand(precisFore.c, b.c) < 1e-6);
        insamlade.push(plats!); kvar.delete(plats);
      }
    }
  }
  assert.deepEqual(insamlade, ['D.C7', 'P7.C7']);
  assert.equal(bunt(bilden(f, langd(f)).frame)?.plats, 'lada');
  assert.equal(langd(ensam(inKort.rorelse, 0)), (inKort.rorelse.frames.length - 1) / inKort.rorelse.fps);
});

test('alla 56 kort kan tas upp med handkontakt och samma benlängder på varje docka', () => {
  const platser = ['D', ...Array.from({length: 7}, (_, i) => 'P' + (i + 1))];
  for (const namn of ['grund', 'camila', 'viktor']) {
    const m = lyft('lyft-' + namn + '-kort-in').rorelse, kropp = dollNamed(namn);
    const samling = las('samling-' + namn);
    const lagda = platser.flatMap(stol => Array.from({length: 7}, (_, i) => {
      const plats = stol + '.C' + (i + 1);
      const giv = samling.moment.find((s: {id: string; plats: string}) => s.id === 'GIV-EGET' && s.plats === plats)?.fil
        ?? samling.rader[plats]?.bytet ?? samling.kortplatser[plats].forval;
      return {plats, kort: lyft(giv).rorelse.frames.at(-1)!.card, ruta: 0};
    }));
    const f = behallKortensLagen(m, lagda)!;
    for (const sida of ['R', 'L'] as const) {
      assert.deepEqual(f[0][sida], (m.insamling?.allaPlatser ?? m.frames)[0][sida]);
      assert.deepEqual(f.at(-1)![sida], (m.insamling?.allaPlatser ?? m.frames).at(-1)![sida]);
    }
    const tagna = new Set<string>();
    for (const [i, x] of f.entries()) {
      const hand = bunt(x), fore = i ? bunt(f[i-1]) : null;
      if (hand && hand.antal > (fore?.antal ?? 0)) {
        const togs = f[i-1].bord!.find(k => k.plats?.includes('.') && !x.bord!.some(n => n.plats === k.plats))!;
        assert.ok(avstand(hand.c, togs.c) < 1e-8);
        assert.ok(Math.cos(hand.yaw! + hand.kortlagen![0].yaw - togs.yaw!) > 0.99999, 'det understa kortets vändning');
        assert.ok(Math.min(...[...x.L.p, ...x.R.p].map(p => fingertoppTillBunt(p, hand))) < 0.012, namn + '/' + togs.plats);
        tagna.add(togs.plats!);
      }
      assert.equal(x.bord!.reduce((sum, b) => sum + b.antal, 0), 56);
      for (const s of ['L','R'] as const) {
        const h = x[s], fel = namn + ' ' + s + ' ruta ' + i;
        assert.ok(Math.abs(avstand(h.e, h.s) - kropp.upperArm) < 0.001 && Math.abs(avstand(h.w, h.e) - kropp.forearm) < 0.001, fel);
        const fram = unit(sub(h.p[9] as Vec3, h.w as Vec3)), underarm = unit(sub(h.w as Vec3, h.e as Vec3));
        assert.ok(dot(fram, underarm) > Math.cos(50 * Math.PI / 180), 'handled ' + fel);
        assert.ok(armIBalenAv(x.R.s as Vec3, x.L.s as Vec3, m.hip as Vec3, h.s as Vec3, h.e as Vec3, h.w as Vec3, kropp) < BALEN.tol, fel);
        const rulle = iRullen(h as Parameters<typeof iRullen>[0], kropp);
        assert.ok(rulle.arm < 0.001 && rulle.hand < 0.001, fel);
      }
    }
    assert.equal(tagna.size, 56);
    assert.equal(bunt(f.at(-1)!)!.antal, 56);
  }
});
