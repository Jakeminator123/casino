import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bilden, ensam, LIVSDELAR, sekvens, type Frame, type Motion} from '../editor/rorelse.ts';
import {livVidOppning} from '../editor/tagning.ts';
import {platsensKamera} from '../../standarden/kameror.ts';
import {dot, sub, unit, cross, type Vec3} from '../../standarden/space.ts';

const las = (namn: string): Motion => JSON.parse(readFileSync(new URL('../rorelser/'+namn+'.json', import.meta.url), 'utf8'));
const v = las('lyft-viktor-vand-eget'), klipp = ensam(v, 0), liv = {fro: 831, delar: [...LIVSDELAR]};
const mm = (a: number[], b: number[]) => 1000*Math.hypot(...a.map((x,j)=>x-b[j]));
const ben = (f: Frame) => [mm(f.R.e,f.R.s),mm(f.R.e,f.R.w),mm(f.R.p[6],f.R.p[5]),mm(f.R.p[7],f.R.p[6]),mm(f.R.p[8],f.R.p[7])];

test('en fri hand i vila får valbar rörelse från alla sju kameror, medan vänstern vänder samma kort', () => {
  const vilande = ensam({...v, frames: v.frames.map(f => ({...f, R:v.frames[0].R}))}, 0);
  const bas = bilden(vilande, 0.95).frame;
  const pa = bilden(vilande, 0.95, [], liv).frame;
  assert.ok(mm(bas.R.w,pa.R.w)>0.3); assert.ok(mm(bas.hv!,pa.hv!)>1);
  assert.deepEqual(pa.L,bas.L); assert.deepEqual(pa.card,bas.card);
  ben(pa).forEach((b,j)=>assert.ok(Math.abs(b-ben(bas)[j])<1e-8));
  for (let plats=1;plats<=7;plats++) {
    const k=platsensKamera(plats), fram=unit(k.forward), x=unit(cross(fram,[0,1,0])), y=cross(x,fram);
    const bild=(punkt: Vec3) => {const d=sub(punkt,k.position); return [dot(d,x)/dot(d,fram),dot(d,y)/dot(d,fram)];};
    assert.ok(mm(bild(pa.R.w as Vec3),bild(bas.R.w as Vec3))>0.015, 'kameran på plats '+plats);
    assert.deepEqual(bild(pa.L.w as Vec3),bild(bas.L.w as Vec3));
  }
  for (const t of klipp.livstycken![0].ankare) assert.deepEqual(bilden(klipp,t,[],liv).frame,bilden(klipp,t).frame,'ankare '+t);
  assert.ok(klipp.livstycken![0].ankare.length >=3, 'kortet blir uppvänt innan händerna är hemma');
  assert.ok(mm(bilden(klipp,.4).frame.R.w, bilden(klipp,.95).frame.R.w)>5, 'Danilos uppmätta fria handled rör sig också med tilläggen avstängda');
});

test('små rörelser bevarar mätta uttryck och en hand mot marker eller kortbunt', () => {
  for (const slag of ['marker','kortbunt'] as const) {
    const frames=v.frames.map(f=>{
      const c=[...f.R.p[8]];
      if (slag === 'kortbunt') c[0] -= 0.24;
      return {...f,a:{...f.a,browDownLeft:0.6},bord:[{slag,antal:2,c,...(slag==='kortbunt' ? {kortlagen:[{x:0,z:0,yaw:0},{x:0.24,z:0,yaw:0}]} : {})}]};
    });
    const q=ensam({...v,frames},0);
    for(let i=0;i<frames.length;i++) {
      const t=i/q.fps,a=bilden(q,t).frame,b=bilden(q,t,[],liv).frame;
      assert.deepEqual(b.R,a.R); assert.deepEqual(b.L,a.L); assert.deepEqual(b.card,a.card); assert.deepEqual(b.bord,a.bord);
      assert.equal(b.a?.browDownLeft,0.6);
      assert.ok((b.a?.eyeBlinkLeft??0)>=(a.a?.eyeBlinkLeft??0));
    }
  }
  assert.ok(v.frames.some((_,i)=>(bilden(klipp,i/klipp.fps,[],liv).frame.a?.eyeBlinkLeft??0)>(bilden(klipp,i/klipp.fps).frame.a?.eyeBlinkLeft??0)+0.05));
});

test('samma frö återskapar tagningen och gamla inspelningar med liv av behåller sina rutor', () => {
  const url = new URLSearchParams('liv=andning,huvud,hand,kropp,blinkning&fro=831');
  const nytt=livVidOppning(url)!;
  assert.deepEqual(nytt,liv); assert.deepEqual(livVidOppning(new URLSearchParams())?.delar,LIVSDELAR);
  const sparat=livVidOppning(new URLSearchParams('liv=av&fro=7'),{liv:nytt});
  assert.deepEqual(bilden(klipp,.95,[],sparat).frame,bilden(klipp,.95,[],liv).frame);
  assert.equal(livVidOppning(url,{liv:null}),undefined);
  assert.deepEqual(bilden(klipp,.95,[],livVidOppning(url,{liv:null})).frame,bilden(klipp,.95).frame);
  assert.equal(livVidOppning(new URLSearchParams('liv=av')),undefined);
  assert.deepEqual(livVidOppning(new URLSearchParams('liv=blinkning,hand&fro=0')), {fro:0,delar:['hand','blinkning']});
  const giv='lyft-grund-p1-danilo', hem='lyft-grund-hem-till-bytet-p1-danilo';
  const falt=sekvens([giv,hem].map(namn=>({namn,rorelse:las(namn)})));
  const tider=falt.livstycken!.flatMap(b=>b.ankare);
  assert.ok(tider.includes(falt.sekvens!.klipp[0]!/falt.fps));
  assert.ok(tider.includes(las(giv).made!.times!.meet!/falt.fps));
  assert.ok(tider.includes(las(giv).rests/falt.fps));
  for(const t of tider) assert.deepEqual(bilden(falt,t,[],liv).frame,bilden(falt,t).frame);
});
