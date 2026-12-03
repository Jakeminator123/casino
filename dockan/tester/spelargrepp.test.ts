import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import * as T from 'three';
import {add, CARD, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {dollNamed} from '../kropp/doll.ts';
import {handFaults, thumbBends, TUMME} from '../kropp/hand-rule.ts';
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
    return skin.skeleton.bones[ix.getComponent(i, b)].name.match(/^(Left|Right)Hand(Thumb|Index|Middle|Ring|Pinky)([123])$/);
  });
  const coord = new Map<number, Vec3>(), v = new T.Vector3(), gap: Record<string, number> = {};
  let tumstod = 0, tumhud = Infinity;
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
      if (led[2] === 'Thumb' && led[3] === '3' && Math.hypot(x-u, z-v) < 1e-8) {
        const innanfor = Math.min(CARD.width / 2 - Math.abs(x), CARD.height / 2 - Math.abs(z));
        const franYtan = bowed - CARD.thickness / 2;
        if (franYtan >= -0.0004 && franYtan <= 0.001) tumstod = Math.max(tumstod, innanfor);
        if (innanfor >= 0.003) tumhud = Math.min(tumhud, franYtan);
      }
    }
    gap[led[2]] = best;
  }
  return {gap, tumstod, tumhud};
}

for (const namn of ['grund','viktor','camila']) {
  const prefix = 'lyft-'+namn+'-';
  test(namn+' bär plats 2 med tummen innanför långsidan och fingrarna över kortänden', () => {
    const m = las(prefix+'bytet-p2-danilo.json');
    // Granskas som ruta 112 i kamera 4. Tummen delar böjen mellan två leder
    // och den fria långsidan lutar svagt uppåt från tumstödet mot kortets kant.
    const prov = m.frames[9], [mellan, ytter] = thumbBends(prov.R.p as Vec3[]);
    const tvar = unit(cross(prov.card.n as Vec3, prov.card.l as Vec3));
    const tumsida = Math.sign(dot(sub(prov.R.p[4] as Vec3, prov.card.c as Vec3), tvar));
    const lutning = Math.asin(-tumsida * tvar[1]) * 180/Math.PI;
    assert.ok(mellan > 20 && ytter < 65, 'tummens böjning i grader '+[mellan,ytter]);
    assert.ok(lutning > 6 && lutning < 18, 'kortets lutning tvärs långsidorna i grader '+lutning);
    for (const f of m.frames.slice(4,m.edge[0])) {
      const {card, R} = f, l = unit(card.l as Vec3), n = unit(card.n as Vec3), a = unit(cross(n,l));
      const franKortet = (j: number) => sub(R.p[j] as Vec3, card.c as Vec3);
      assert.ok(CARD.width / 2 - Math.abs(dot(franKortet(4),a)) >= 0.005);
      assert.ok(dot(franKortet(4),n) > 0 && dot(franKortet(8),n) < 0);
      const kortande = CARD.height / 2;
      assert.ok(Math.abs(dot(franKortet(7),l)) > kortande && Math.abs(dot(franKortet(8),l)) < kortande);
    }
  });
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
      for (let i=1; i<m.edge[1]; i++) {
        const f = m.frames[i], [mellan, ytter] = thumbBends(f.R.p as Vec3[]);
        assert.ok(kortOver(f.card as Kort,under) >= -0.00015,fil+' ruta '+i);
        assert.ok(mellan <= TUMME.mcp[1]+0.5 && ytter <= TUMME.ip[1]+0.5,fil+' tumleder i ruta '+i);
      }
    }
  });

  test(namn+' lägger sitt första kort vid den egna kortplatsen och låter plats 4:s andra kort ta stöd före släppet', () => {
    const eget = las(prefix+'fler-danilo-dealern-kort-1.json');
    const mal = eget.frames[eget.rests!].card.c[2];
    assert.ok(Math.max(...eget.frames.map(f=>f.card.c[2]-mal)) < CARD.height/2 + 0.006);
    // Danilos vänster reser kortet mot högern. I ruta 30 kastades handleden
    // åt sidan och tillbaka när stödet bytte till lillfingret för en ruta.
    for (let t = 29; t <= 31; t++) {
      const {L, card} = eget.frames[t];
      const inSteg = sub(L.w as Vec3, eget.frames[t-1].L.w as Vec3);
      const utSteg = sub(eget.frames[t+1].L.w as Vec3, L.w as Vec3);
      assert.ok(Math.max(length(inSteg), length(utSteg), length(sub(utSteg, inSteg))) < 0.035, 'vänster handled vid ruta '+t);
      assert.deepEqual(handFaults(L.p as Vec3[], -1, null, card as Kort).filter(f => f.kind === 'kortet' || f.kind === 'filten'), []);
    }
    const andra = las(prefix+'bytet-p4c2-danilo.json'), under = underFor('P4.C2');
    for (const f of andra.frames.slice(andra.edge[0]+3,andra.edge[1]+1)) {
      assert.ok(kortOver(f.card as Kort,under) < 0.001, 'kortkanten ska nå underlaget när fingrarna öppnas');
    }
  });

  const glb = new URL('../bygge/modeller/docka/standarddocka_'+namn+'.glb',import.meta.url);
  test(namn+' har hudstöd på båda sidor av kortet och fri vänsterhand vid 0,85 s på plats 4',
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
      for (const [file, frame] of [['bytet-p1-danilo',4], ['bytet-p2-danilo',8.5], ['bytet-p2-danilo',9],
        ['bytet-p2-danilo',12], ['bytet-p4c2-danilo',14], ['bytet-p4c2-danilo',27], ['bytet-p4c2-danilo',33],
        ['bytet-p7-frasse',5], ['hem-till-bytet-p4-danilo',-2.5], ['fler-danilo-dealern-kort-1',30],
        ['fler-danilo-dealern-kort-1',31]] as const) {
        // (ett minus räknas från rörelsens slut: svansen till bytet är 0,85 s i Jakobs godkända handbyte, nr 310, två och en
        // halv ruta före bytet; med handen i storleken mellan är den en ruta längre, och ögonblicket är detsamma före bytet)
        const m = las(prefix+file+'.json'), f = bilden(ensam(m,4),(frame < 0 ? m.frameCount + frame : frame)/m.fps).frame;
        rig.pose({hip:m.hip as Vec3,shoulders:[f.R.s,f.L.s] as [Vec3,Vec3],looks:sub(f.g as Vec3,f.h as Vec3),
          arms:[f.R,f.L].map(h=>({shoulder:h.s as Vec3,elbow:h.e as Vec3,wrist:h.w as Vec3})),hands:[hand(f.R,1),hand(f.L,-1)]});
        rig.root.updateMatrixWorld(true);
        skin.skeleton.update();
        const {gap: right, tumstod, tumhud} = matHanden(skin,'Right',f);
        if (file === 'fler-danilo-dealern-kort-1') {
          const vanster = matHanden(skin,'Left',f).gap;
          if (frame === 30) assert.ok(vanster.Index < 0.001, 'vänster pekfinger stöder kortet före bytet');
          else assert.ok(Math.min(...Object.values(right)) < 0.001 && Math.min(...Object.values(vanster)) > 0.005, 'högern har tagit kortet och vänstern är fri');
        } else if (file.startsWith('hem')) {
          const free = Math.min(...Object.values(matHanden(skin,'Left',f).gap));
          assert.ok(free>0.001 && Math.min(...Object.values(right))<0.0025, file+' vänster/höger i mm '+[free,Math.min(...Object.values(right))].map(x=>(1000*x).toFixed(2)));
        } else {
          assert.ok(right.Thumb<0.001 && Math.min(right.Index,right.Middle)<0.001,file+' tum/finger i mm '+[right.Thumb,Math.min(right.Index,right.Middle)].map(x=>(1000*x).toFixed(2)));
          assert.ok(tumstod > 0.003 && tumhud >= -0.0008, file+' ruta '+frame+' stödd kant / tumhud i mm '+[tumstod,tumhud].map(x=>(1000*x).toFixed(2)));
        }
      }
    });
}
