// Bordets filt och kamerans läge ligger fast när en äldre bordsmodell ställs på golvet.
// Där lokala dockor har byggts prövas även de verkliga fotsulorna i vila och under en giv.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {LIVE} from '../../standarden/table-live.ts';
import {type Vec3} from '../../standarden/space.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import {loadFigure} from '../kropp/figure-model.ts';
import {GOLV, RUMMETS_Z, stallBordet} from '../editor/rum.ts';
import {kameraVy} from '../editor/scen.ts';
import type {Motion} from '../editor/rorelse.ts';

const near = (a: number, b: number, tolerance = 0.0001) => assert.ok(Math.abs(a - b) <= tolerance, `${a} mot ${b}`);

test('det gamla och det nya bordet har filten på samma höjd och fotplattorna på golvet', () => {
  for (const height of [0.95, LIVE.floor.feltOverFloor]) {
    const table = new T.Group();
    function part(name: string, bottom: number, top: number, z = 0) {
      const m = new T.Mesh(new T.BoxGeometry(0.1, top - bottom, 0.1));
      m.name = name; m.position.set(0, (top + bottom) / 2, z); table.add(m); return m;
    }
    const felt = part('bord_filt', height - 0.001, height), shoe = part('sko', height, height + 0.14);
    for (const side of ['h', 'v']) {
      part('bord_ben_' + side, 0.015, height - 0.16);
      part('bord_benplatta_' + side, 0, 0.015);
    }
    stallBordet(table);
    const box = (m: T.Object3D) => new T.Box3().setFromObject(m);
    near(box(felt).max.y, 0); near(box(shoe).min.y, 0);
    for (const side of ['h', 'v']) {
      const leg = box(table.getObjectByName('bord_ben_' + side)!), base = box(table.getObjectByName('bord_benplatta_' + side)!);
      near(leg.max.y, -0.16); near(leg.min.y, base.max.y); near(base.min.y, GOLV);
    }
    near(table.position.z, LIVE.edge[2]);
  }
  assert.equal(LIVE.dealer.sits, false);
  const sideCamera = kameraVy('sida');
  near(sideCamera.pos[0], -24); near(sideCamera.pos[1], 3.05);
  near(sideCamera.mot[1], -0.15); near(sideCamera.mot[2], RUMMETS_Z - 0.05);
});

const root = path.resolve(import.meta.dirname, '..');
for (const name of ['grund', 'viktor', 'camila'] as const) {
  const glb = path.join(root, 'bygge', 'modeller', 'docka', `standarddocka_${name}.glb`);
  test(`${name} har båda skinnsulorna på golvet i vilan och när handen sträcks ut`, {skip: !existsSync(glb) && 'lokal GLB saknas'}, async () => {
    if (typeof globalThis.ProgressEvent === 'undefined') {
      Object.defineProperty(globalThis, 'ProgressEvent', {value: class extends Event {
        constructor(type: string, detail: object) { super(type); Object.assign(this, detail); }
      }});
    }
    const doll = LIVE_DOLLS[name], rig = await loadFigure('data:model/gltf-binary;base64,' + readFileSync(glb).toString('base64'), {arm: doll.upperArm + doll.forearm});
    let skin!: T.SkinnedMesh;
    rig.root.traverse(m => { if ((m as T.SkinnedMesh).isSkinnedMesh) skin = m as T.SkinnedMesh; });
    const bone = (key: string) => rig.root.getObjectByName(key)!.getWorldPosition(new T.Vector3());
    const sides = ['Right', 'Left'];
    const lengths = sides.map(s => [bone(s + 'UpLeg').distanceTo(bone(s + 'Leg')), bone(s + 'Leg').distanceTo(bone(s + 'Foot'))]);
    const indices = skin.geometry.attributes.skinIndex, weights = skin.geometry.attributes.skinWeight;
    const soles = sides.map(s => {
      const points: number[] = [];
      for (let i = 0; i < indices.count; i++) {
        let main = 0;
        for (let j = 1; j < 4; j++) if (weights.getComponent(i, j) > weights.getComponent(i, main)) main = j;
        const b = skin.skeleton.bones[indices.getComponent(i, main)].name;
        if (b === s + 'Foot' || b === s + 'ToeBase') points.push(i);
      }
      assert.ok(points.length); return points;
    });
    const read = (file: string) => JSON.parse(readFileSync(path.join(root, 'rorelser', file + '.json'), 'utf8'));
    const samling = read('samling-' + name);
    for (const clip of [samling.forval['vantan-1'], samling.forval.p1, samling.forval.p7]) {
      const m: Motion = read(clip), fixed: T.Vector3[] = [];
      for (const frame of [m.frames[0], m.frames[m.rests ?? Math.floor(m.frames.length / 2)], m.frames.at(-1)!]) {
        rig.pose({hip: m.hip as Vec3, shoulders: [frame.R.s, frame.L.s] as [Vec3, Vec3],
          arms: [frame.R, frame.L].map(h => ({shoulder: h.s as Vec3, elbow: h.e as Vec3, wrist: h.w as Vec3})), hands: [null, null], looks: [0, 0, 1]});
        skin.skeleton.update();
        sides.forEach((s, i) => {
          const thigh = bone(s + 'UpLeg'), knee = bone(s + 'Leg'), ankle = bone(s + 'Foot');
          near(thigh.distanceTo(knee), lengths[i][0]); near(knee.distanceTo(ankle), lengths[i][1]);
          const bend = knee.clone().sub(thigh).angleTo(ankle.clone().sub(knee)) * 180 / Math.PI;
          assert.ok(bend > 5 && bend < 40, `${s} böjt ${bend}°`);
          const vertex = new T.Vector3();
          near(Math.min(...soles[i].map(n => skin.getVertexPosition(n, vertex).applyMatrix4(skin.matrixWorld).y)), GOLV);
          if (fixed[i]) near(ankle.distanceTo(fixed[i]), 0); else fixed[i] = ankle;
        });
      }
    }
  });
}
