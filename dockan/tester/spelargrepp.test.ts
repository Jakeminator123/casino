import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import * as T from 'three';
import {add, CARD, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {dollNamed} from '../kropp/doll.ts';
import {loadFigure} from '../kropp/figure-model.ts';
import {punktPaKortet} from '../kropp/korttumboj.ts';
import {bilden, ensam, type Frame, type Motion} from '../editor/rorelse.ts';
import {kortOver, underFor} from '../verktyg/lyft/kortet.ts';
import type {Kort} from '../verktyg/lyft/smasaker.ts';

const dir = new URL('../rorelser/', import.meta.url);
const las = (fil: string): Motion => JSON.parse(readFileSync(new URL(fil, dir), 'utf8'));

/** Avståndet från huden till det välvda kortet med rundade hörn. Prova
 * trianglarna med högst 1 mm steg. Skelettets ledpunkter ligger inne i huden. */
function matHanden(skin: T.SkinnedMesh, sida: string, f: Frame) {
  const g = skin.geometry, ix = g.attributes.skinIndex, wt = g.attributes.skinWeight;
  const kort = f.card, n = unit(kort.n as Vec3), l = unit(kort.l as Vec3), a = unit(cross(n, l));
  const finger = Array.from({length: ix.count}, (_, i) => {
    let b = 0;
    for (let j = 1; j < 4; j++) if (wt.getComponent(i, j) > wt.getComponent(i, b)) b = j;
    return skin.skeleton.bones[ix.getComponent(i, b)].name.match(/^(Left|Right)Hand(Thumb|Index|Middle|Ring|Pinky)[123]$/);
  });
  const coord = new Map<number, Vec3>(), v = new T.Vector3(), gap: Record<string, number> = {};
  function local(i: number) {
    if (!coord.has(i)) {
      const p = sub(skin.getVertexPosition(i,v).applyMatrix4(skin.matrixWorld).toArray(), kort.c as Vec3);
      coord.set(i, [dot(p,a), dot(p,n), dot(p,l)]);
    }
    return coord.get(i)!;
  }
  for (let i=0; i<g.index!.count; i+=3) {
    const ids = [0,1,2].map(j=>g.index!.getX(i+j)), led = ids.map(j=>finger[j]).find(s=>s?.[1]===sida);
    if (!led) continue;
    const [A,B,C] = ids.map(local), ab = sub(B,A), ac = sub(C,A);
    const steps = Math.max(1, Math.ceil(Math.max(length(ab),length(ac),length(sub(B,C)))/0.001));
    let best = gap[led[2]] ?? Infinity;
    for (let j=0; j<=steps; j++) for (let k=0; k<=steps-j; k++) {
      const [x,y,z] = add(A, add(mul(ab,j/steps),mul(ac,k/steps)));
      const [u,v] = punktPaKortet(x,z);
      const bowed = y+(kort.b?.[0]??0)*(2*u/CARD.width)**2+(kort.b?.[1]??0)*(2*v/CARD.height)**2;
      best = Math.min(best,Math.hypot(x-u,z-v,Math.max(0,Math.abs(bowed)-CARD.thickness/2)));
    }
    gap[led[2]] = best;
  }
  return gap;
}

for (const namn of ['grund','viktor','camila']) {
  const prefix = 'lyft-'+namn+'-';
  test(namn+' delar samma handbyte mellan klippen och håller varenda spelargiv över underlaget', () => {
    const alla = readdirSync(dir).filter(f => f.startsWith(prefix+'bytet-p') && f.endsWith('.json'));
    assert.ok(alla.length >= 7*7);
    const byten = Object.fromEntries(['danilo','frasse'].map(k => [k,las(prefix+'hem-till-bytet-p4-'+k+'.json').frames.at(-1)!]));
    for (const fil of alla) {
      const m = las(fil), from = byten[fil.endsWith('-danilo.json') ? 'danilo' : 'frasse'];
      assert.deepEqual(m.frames[0].card,from.card,fil);
      assert.deepEqual(m.frames[0].R.p,from.R.p,fil);
      assert.deepEqual(m.frames[0].L.p,from.L.p,fil);
      const under = underFor(Array.isArray(m.to) ? m.to[0] : m.to ?? null);
      for (let i=1;i<m.edge[1];i++) assert.ok(kortOver(m.frames[i].card as Kort,under)>=-0.00015,fil+' ruta '+i);
    }
  });

  const glb = new URL('../bygge/modeller/docka/standarddocka_'+namn+'.glb',import.meta.url);
  test(namn+' håller kortet vid plats 1 och 2 och har fri vänsterhand vid 0,85 s på plats 4',
    {skip: !existsSync(glb) && 'lokal GLB saknas'}, async () => {
      if (typeof globalThis.ProgressEvent==='undefined') Object.defineProperty(globalThis,'ProgressEvent',{value:class extends Event{
        constructor(type:string,detail:object){super(type);Object.assign(this,detail);}
      }});
      const d = dollNamed(namn), rig = await loadFigure('data:model/gltf-binary;base64,'+readFileSync(glb).toString('base64'),{arm:d.upperArm+d.forearm});
      let skin!: T.SkinnedMesh;
      rig.root.traverse(o=>{if ((o as T.SkinnedMesh).isSkinnedMesh) skin=o as T.SkinnedMesh;});
      const hand = (h: Frame['R'], s: number) => {
        const p = h.p as Vec3[];
        return {points:p,forward:sub(mul(add(p[9],p[12]),0.5),p[0]),palm:mul(cross(sub(p[5],p[0]),sub(p[17],p[0])),s)};
      };
      for (const [file, frame] of [['bytet-p1-danilo',4], ['bytet-p2-danilo',12], ['hem-till-bytet-p4-danilo',25.5]] as const) {
        const m = las(prefix+file+'.json'), f = bilden(ensam(m,4),frame/m.fps).frame;
        rig.pose({hip:m.hip as Vec3,shoulders:[f.R.s,f.L.s] as [Vec3,Vec3],looks:sub(f.g as Vec3,f.h as Vec3),
          arms:[f.R,f.L].map(h=>({shoulder:h.s as Vec3,elbow:h.e as Vec3,wrist:h.w as Vec3})),hands:[hand(f.R,1),hand(f.L,-1)]});
        rig.root.updateMatrixWorld(true);
        skin.skeleton.update();
        const right = matHanden(skin,'Right',f);
        if (file.startsWith('hem')) {
          const free = Math.min(...Object.values(matHanden(skin,'Left',f)));
          assert.ok(free>0.001 && Math.min(...Object.values(right))<0.0025, file+' vänster/höger i mm '+[free,Math.min(...Object.values(right))].map(x=>(1000*x).toFixed(2)));
        } else {
          assert.ok(right.Thumb<0.001 && Math.min(right.Index,right.Middle)<0.001,file+' tum/finger i mm '+[right.Thumb,Math.min(right.Index,right.Middle)].map(x=>(1000*x).toFixed(2)));
        }
      }
    });
}
