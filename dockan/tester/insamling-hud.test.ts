import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import * as T from 'three';
import {add, CARD, cross, dot, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {dollNamed} from '../kropp/doll.ts';
import {handFaults} from '../kropp/hand-rule.ts';
import {loadFigure} from '../kropp/figure-model.ts';
import {insamlingForUppstallning} from '../editor/kortinsamling.ts';
import {bilden, ensam, type Bordssak, type Frame, type Motion} from '../editor/rorelse.ts';

const platser = ['D', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'];
const val = [['P7.C1'], ['D.C1', 'D.C2', 'P7.C1', 'P7.C2'],
  platser.flatMap(p => Array.from({length: 7}, (_, i) => p + '.C' + (i + 1)))];

function barRutor(m: Motion) {
  const spel = ensam(m, 1);
  return m.frames.flatMap((f, i) => {
    const b = f.bord?.find(k => k.plats === 'hand' && k.c[1] > 0.035 && k.tumgrepp === 1);
    if (!b) return [];
    const rutor = m.frames[i+1]?.bord?.some(k => k.plats === 'hand') ? [i,i+0.5] : [i];
    return rutor.map(ruta => {
      const f = bilden(spel,ruta/m.fps).frame;
      return {ruta,f,b:f.bord!.find(k => k.plats === 'hand')!};
    });
  });
}

// Klipp trianglarna mot den raka delen av kortets långkant. Hörnradien
// ligger utanför detta snitt. Ett finger helt utanför avtrycket bär inte.
function skar(poly: Vec3[], led: 0 | 2, tecken: number, gran: number): Vec3[] {
  const klippt: Vec3[] = [];
  for (let i=0; i<poly.length; i++) {
    const a=poly[(i+poly.length-1)%poly.length], b=poly[i], da=gran-tecken*a[led], db=gran-tecken*b[led];
    if ((da>=0)!==(db>=0)) klippt.push(add(a,mul(sub(b,a),da/(da-db))));
    if (db>=0) klippt.push(b);
  }
  return klippt;
}

function fingertoppar(skin: T.SkinnedMesh) {
  const g=skin.geometry, leder=g.attributes.skinIndex, vikter=g.attributes.skinWeight;
  const namn=Array.from({length:leder.count}, (_, i) => {
    let starkast=0;
    for (let j=1; j<4; j++) if (vikter.getComponent(i,j)>vikter.getComponent(i,starkast)) starkast=j;
    return skin.skeleton.bones[leder.getComponent(i,starkast)].name;
  });
  const trianglar: {finger: string; leder: number[]}[] = [];
  for (let i=0; i<g.index!.count; i+=3) {
    const idx=[0,1,2].map(j=>g.index!.getX(i+j));
    const finger=idx.map(j=>namn[j]).find(n=>/^RightHand(Thumb|Index|Middle)3$/.test(n));
    if (finger) trianglar.push({finger, leder:idx});
  }
  return (b: Bordssak) => {
    const mal=new T.Vector3(), punkter=new Map<number, Vec3>();
    const co=Math.cos(b.yaw??0), si=Math.sin(b.yaw??0);
    function lokal(i: number) {
      if (!punkter.has(i)) {
        const q=skin.getVertexPosition(i,mal).applyMatrix4(skin.matrixWorld), dx=q.x-b.c[0], dz=q.z-b.c[2];
        punkter.set(i,[dx*co-dz*si,q.y-b.c[1],dx*si+dz*co]);
      }
      return punkter.get(i)!;
    }
    const y: Record<string,number[]>={RightHandThumb3:[],RightHandIndex3:[],RightHandMiddle3:[]};
    for (const {finger,leder} of trianglar) {
      let a=leder.map(lokal);
      for (const sign of [-1,1]) a=skar(skar(a,0,sign,CARD.width/2),2,sign,CARD.height/2-0.003);
      y[finger].push(...a.map(p=>p[1]));
    }
    return y;
  };
}

for (const namn of ['grund','camila','viktor']) {
  const m: Motion=JSON.parse(readFileSync(new URL('../rorelser/lyft-'+namn+'-kort-in.json',import.meta.url),'utf8'));
  const glb=new URL('../bygge/modeller/docka/standarddocka_'+namn+'.glb',import.meta.url);
  test(namn+' bär med mjukt böjd tumme och öppnar greppet sammanhängande',()=>{
    const grader=(p:number[][],i:number) => {
      const ben=(j:number)=>unit(sub(p[j] as Vec3,p[j-1] as Vec3));
      return Math.acos(Math.max(-1,Math.min(1,dot(ben(i),ben(i+1)))))*180/Math.PI;
    };
    const hand=m.frames[135].R.p;
    assert.ok(grader(hand,2)<30 && grader(hand,3)<40,'grundformen i ruta 135');
    for (const rorelse of [m,...val.map(kort=>insamlingForUppstallning(m,kort))]) {
      const spel=ensam(rorelse,1), slapp=rorelse.frames.findIndex(f=>f.bord?.some(b=>b.plats==='lada'));
      assert.ok(slapp>0);
      let sist=90;
      for(let i=slapp-1;i<=slapp+8;i+=1/8){
        const v=grader(bilden(spel,i/rorelse.fps).frame.R.p,3);
        assert.ok(v<=sist+0.15,'ytterleden öppnar sig efter buntsläppet i ruta '+i);
        sist=v;
      }
      for(const {ruta,f,b} of barRutor(rorelse)){
        assert.ok(grader(f.R.p,2)<44 && grader(f.R.p,3)<60,b.antal+' kort, tumveck i ruta '+ruta);
      }
    }
  });
  test(namn+' viker pekfingret runt kortkanten utan att skära filten eller korsa tummen',()=>{
    const spel=ensam(m,1);
    const grepp=m.frames.findIndex(f=>f.bord?.some(b=>b.plats==='hand' && (b.tumgrepp??0)>0.98));
    const slapp=m.frames.findIndex(f=>f.bord?.some(b=>b.plats==='lada'));
    assert.ok(grepp>0 && slapp>grepp);
    for (let i=grepp-1; i<=slapp+7; i+=1/8) {
      const {frame}=bilden(spel,i/30);
      assert.deepEqual(handFaults(frame.R.p as Vec3[],1,null,null),[], 'ruta '+i);
    }
  });
  test(namn+' bär tunna och tjocka buntar med tummen över och pekfingret under',()=>{
    for (const kort of val) {
      const rutor=barRutor(insamlingForUppstallning(m,kort));
      assert.ok(rutor.length>=5);
      for (const {ruta,f,b} of rutor) {
        const topp=b.c[1]+b.antal*CARD.thickness;
        assert.ok(Math.abs(f.R.p[4][1]-topp-0.008)<0.0025, kort.length+' kort, tumme ruta '+ruta);
        assert.ok(f.R.p[8][1]<b.c[1]-0.005, kort.length+' kort, pekfinger ruta '+ruta);
      }
    }
  });
  test(namn+' har en bärande pekdyna under papperet och tumhud på översta kortet',
    {skip:!existsSync(glb)&&'lokal GLB saknas'},async()=>{
      if (typeof globalThis.ProgressEvent==='undefined') Object.defineProperty(globalThis,'ProgressEvent',{value:class extends Event{
        constructor(type:string,detail:object){super(type);Object.assign(this,detail);}
      }});
      const doll=dollNamed(namn), rig=await loadFigure('data:model/gltf-binary;base64,'+readFileSync(glb).toString('base64'),{arm:doll.upperArm+doll.forearm});
      let skin!: T.SkinnedMesh;
      rig.root.traverse(o=>{if ((o as T.SkinnedMesh).isSkinnedMesh) skin=o as T.SkinnedMesh;});
      const mat=fingertoppar(skin);
      const hand=(h: Frame['R'], sign:number)=>{
        const p=h.p as Vec3[];
        return {points:p,forward:sub(mul(add(p[9],p[12]),0.5),p[0]),palm:mul(cross(sub(p[5],p[0]),sub(p[17],p[0])),sign)};
      };
      for (const rorelse of [m,...val.map(k=>insamlingForUppstallning(m,k))]) {
        for (const {ruta,f,b} of barRutor(rorelse)) {
          rig.pose({hip:m.hip as Vec3,shoulders:[f.R.s,f.L.s] as [Vec3,Vec3],looks:sub(f.g as Vec3,f.h as Vec3),
            arms:[f.R,f.L].map(h=>({shoulder:h.s as Vec3, elbow:h.e as Vec3,wrist:h.w as Vec3})),
            hands:[hand(f.R,1),hand(f.L,-1)]});
          rig.root.updateMatrixWorld(true);skin.skeleton.update();
          const y=mat(b), topp=b.antal*CARD.thickness, tum=Math.min(...y.RightHandThumb3)-topp, pek=Math.max(...y.RightHandIndex3);
          const ord=b.antal+' kort, ruta '+ruta+', tum/pek '+(tum*1000).toFixed(2)+'/'+(pek*1000).toFixed(2)+' mm';
          assert.ok(Math.abs(tum)<0.002 && Math.abs(pek)<0.002,ord);
          if (rorelse === m && ruta>=133) {
            assert.ok(Math.abs(tum) <= (ruta===135 ? 0.0001 : 0.00025),ord);
          }
          const lang=y.RightHandMiddle3;
          assert.ok(!lang.length || Math.min(...lang)>topp-0.001 || Math.max(...lang)<0.001,ord+', långfingret');
        }
      }
    });
}
