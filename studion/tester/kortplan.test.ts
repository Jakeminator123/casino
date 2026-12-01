import test from "node:test";
import assert from "node:assert/strict";
import { STANDARD } from "../../standarden/standard.ts";
import { LIVE, liveCardCorners, liveOverlap } from "../../standarden/table-live.ts";
import type { Vec3 } from "../../standarden/space.ts";
import { kortIOrdning, kortmatris, kortplan, type Kortplats } from "../sidor/lib/kortplan.ts";

const platser: Kortplats[] = STANDARD.kortplatser().map(({id, at, heading}) => {
  const [plats, nr] = id.split(".C");
  return {id, plats: plats.replace("P", ""), kort: Number(nr), x: at[0], z: at[2], vinkel: heading};
});

/** Hörnen på den SVG-rektangel som båda vyerna ritar, tillbaka i bordets meter. */
function ritadeHorn(p: Kortplats): Vec3[] {
  const [a, b, c, d, x, z] = kortmatris(p), w = kortplan.kortbredd, h = kortplan.kortlangd;
  return [[0,0], [w,0], [w,h], [0,h]].map(([u,v]) => [(a*u+c*v+x)/1000, 0, (b*u+d*v+z)/1000]);
}

test("kartornas 56 kort har samma fyra hörn, skala och överlapp som i Dockan", () => {
  assert.equal(platser.length, 56);
  assert.deepEqual([kortplan.kortbredd, kortplan.kortlangd], [63,88]);
  const ritade = platser.map(ritadeHorn), dockans = platser.map(p => liveCardCorners(p.id)!);
  for (const [i,p] of platser.entries()) {
    ritade[i].forEach((v, j) => assert.ok(Math.hypot(v[0]-dockans[i][j][0], v[2]-dockans[i][j][2]) < 1e-10, p.id));
    for (let j=i+1; j<platser.length; j++)
      assert.equal(liveOverlap(ritade[i],ritade[j]), liveOverlap(dockans[i],dockans[j]), p.id + " och " + platser[j].id);
  }
});

test("dealerns kort är stående på filten och de två ytterplatsernas kort lutar åt varsitt håll", () => {
  const horn = (id: string) => ritadeHorn(platser.find(p=>p.id === id)!);
  for (let i=1; i<=7; i++) {
    const h = horn("D.C"+i), langsidaX = Math.abs(h[3][0]-h[0][0]), langsidaZ = Math.abs(h[3][2]-h[0][2]);
    assert.ok(langsidaZ > langsidaX, "D.C"+i);
  }
  assert.ok(horn("P1.C1")[0][0] < horn("P1.C1")[3][0]);
  assert.ok(horn("P7.C1")[0][0] > horn("P7.C1")[3][0]);
  assert.deepEqual(kortIOrdning([...platser].reverse()).map(p=>p.id), platser.map(p=>p.id).sort());
  for (const p of platser) for (const [x,,z] of horn(p.id)) {
    assert.ok(z >= LIVE.felt.edgeZ && Math.hypot(x-LIVE.felt.centre[0], z-LIVE.felt.centre[2]) <= LIVE.felt.radius);
  }
});
