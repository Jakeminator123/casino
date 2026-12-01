import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CARD, add, cross, mul, type Vec3} from '../../standarden/space.ts';
import * as T from 'three';
import {doltSkokort, kortytor, RYGGTRYCK, tryckISkon} from '../editor/kort-ytor.ts';
import {avstandTillPappret, kortkantshojd, tumbojensDjup} from '../kropp/korttumboj.ts';
import {handFaults} from '../kropp/hand-rule.ts';
import {ensam, rutaVid, type Motion} from '../editor/rorelse.ts';

test('papprets hela ytterkontur, UV och sidokant har standardkortets mått', () => {
  const ytor = kortytor(),
    precis = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.000001);
  for (const [namn, g] of Object.entries(ytor)) {
    g.computeBoundingBox();
    const box = g.boundingBox!;
    precis(box.max.x - box.min.x, CARD.width);
    precis(box.max.z - box.min.z, CARD.height);
    if (namn === 'kant') {
      precis(box.max.y - box.min.y, CARD.thickness);
      assert.ok(g.index!.count > 0);
      continue;
    }
    const p = g.getAttribute('position'),
      uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      precis(uv.getX(i), 0.5 + p.getX(i) / CARD.width);
      precis(uv.getY(i), 0.5 + ((namn === 'fram' ? -1 : 1) * p.getZ(i)) / CARD.height);
      const dx = Math.max(0, Math.abs(p.getX(i)) - CARD.width / 2 + CARD.corner),
        dz = Math.max(0, Math.abs(p.getZ(i)) - CARD.height / 2 + CARD.corner);
      assert.ok(Math.hypot(dx, dz) <= CARD.corner + 0.000001);
    }
  }
  const matning = JSON.parse(readFileSync(new URL('../../live-bj/data/uppsattning.json', import.meta.url), 'utf8'));
  const [langd, bredd] = matning.shoe.card_when_drawn.pattern_mm;
  precis(RYGGTRYCK.bredd, bredd / 1000);
  precis(RYGGTRYCK.langd, langd / 1000);
  assert.ok(RYGGTRYCK.bredd < CARD.width && RYGGTRYCK.langd < CARD.height);
});

test('den lilla böjningen ligger vid tummen, och kortet är plant i vila och efter lyftet', () => {
  const {fram, rygg, kant} = kortytor();
  for (const g of [fram, rygg, kant]) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      for (const fas of [undefined, 0, 1]) assert.equal(Math.abs(kortkantshojd(x, z, fas)), 0);
      const y = kortkantshojd(x, z, 0.4);
      assert.ok(y >= -0.0014 && y <= 0);
      if (Math.abs(x + 0.02) >= 0.011 || z >= -CARD.height / 2 + 0.016) assert.equal(Math.abs(y), 0);
    }
  }
  assert.equal(tumbojensDjup(0.4), 0.0014);
  assert.equal(kortkantshojd(-0.02, -CARD.height / 2, 0.4), -0.0014);
});

test('fingerbenet prövas mot det rundade, böjda pappret och kan inte stickas igenom', () => {
  const fas = 0.4, x = -0.020, z = -CARD.height / 2 + 0.002;
  assert.ok(avstandTillPappret(x, 0, z, fas).avstand > 0.0011);
  assert.equal(avstandTillPappret(x, kortkantshojd(x, z, fas), z, fas).avstand, 0);
  assert.ok(avstandTillPappret(CARD.width / 2, 0, CARD.height / 2, fas).avstand > 0.0014);
  const m: Motion = JSON.parse(readFileSync(new URL('../rorelser/lyft-grund-vand-eget.json', import.meta.url), 'utf8'));
  const {frame} = rutaVid(ensam(m, 4), 44.4 / m.fps), {card} = frame;
  const fysisktKort = {...card, c: card.c as Vec3, n: card.n as Vec3, l: card.l as Vec3};
  const p = frame.L.p as Vec3[];
  const iKortet = (punkter: Vec3[]) => handFaults(punkter, -1, null, fysisktKort).filter((f) => f.kind === 'kortet');
  assert.deepEqual(iKortet(p), []);
  const mitt = add(fysisktKort.c, add(mul(cross(fysisktKort.n, fysisktKort.l), x), mul(fysisktKort.l, z)));
  const genom = [...p];
  genom[3] = add(mitt, mul(fysisktKort.n, -0.012));
  genom[4] = add(mitt, mul(fysisktKort.n, 0.012));
  assert.ok(iKortet(genom).some((f) => f.fingers.includes(0)));
});

test('skon visar bara ett frontblad och de bakre kortens tryck sträcker sig över samma UV-yta', () => {
  assert.ok(doltSkokort('sko_kort_1'));
  assert.ok(!doltSkokort('sko_kort_2') && !doltSkokort('sko_kortbunt'));
  assert.ok(doltSkokort('sko_kort_2', true) && doltSkokort('sko_kortbunt', true));
  const sko = new T.Group(),
    blad = new T.Group(),
    atlas = new T.MeshBasicMaterial();
  atlas.name = 'kort';
  blad.name = 'sko_kort_2';
  sko.add(blad);
  const yta = new T.Mesh(kortytor().fram, atlas),
    kant = new T.Mesh(kortytor().kant, new T.MeshBasicMaterial());
  blad.add(yta, kant);
  const rygg = new T.MeshBasicMaterial(),
    vit = new T.MeshBasicMaterial();
  tryckISkon(sko, rygg, vit);
  assert.equal(yta.material, rygg);
  assert.equal(kant.material, vit);
  const uv = yta.geometry.getAttribute('uv'),
    p = yta.geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    assert.ok(Math.abs(uv.getX(i) - 0.5 - p.getX(i) / CARD.width) < 0.000001);
    assert.ok(Math.abs(uv.getY(i) - 0.5 - p.getZ(i) / CARD.height) < 0.000001);
  }
});

test('den byggda vändningen lämnar hela pappret ovanför filten vid 240 bilder per sekund', () => {
  const m: Motion = JSON.parse(readFileSync(new URL('../rorelser/lyft-grund-vand-eget.json', import.meta.url), 'utf8'));
  const f = ensam(m, 4),
    ytor = kortytor();
  let bojd = false;
  for (let i = 0; i <= (m.frameCount - 1) * 8; i++) {
    const c = rutaVid(f, i / (m.fps * 8)).frame.card,
      djup = tumbojensDjup(c.tumfas),
      tvar = c.n[2] * c.l[0] - c.n[0] * c.l[2];
    if (Math.abs(c.n[1]) > 0.999) assert.equal(djup, 0);
    if (!djup) continue;
    bojd = true;
    for (const g of Object.values(ytor)) {
      const p = g.getAttribute('position');
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j),
          z = p.getZ(j),
          y = p.getY(j) + kortkantshojd(x, z, c.tumfas);
        assert.ok(c.c[1] + tvar * x + c.n[1] * y + c.l[1] * z >= -0.0001, 'filten i ruta ' + i / 8);
      }
    }
  }
  assert.ok(bojd, 'vändningen böjer tumänden när kortet lyfts');
  assert.equal(tumbojensDjup(m.frames[0].card.tumfas), 0);
  assert.equal(tumbojensDjup(m.frames.at(-1)!.card.tumfas), 0);
});
