import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CARD, add, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {LIVE, liveBox, liveCardOutline, liveOverlap} from '../../standarden/table-live.ts';
import {boneLengths, handFaults} from '../kropp/hand-rule.ts';
import {dollNamed} from '../kropp/doll.ts';
import {armIBalenAv, BALEN, iRullen} from '../verktyg/lyft/armen.ts';
import {behallKortensLagen, insamlingForUppstallning, medKortenISlasken} from '../editor/kortinsamling.ts';
import {delaInsamlingen} from '../editor/insamlingsklipp.ts';
import {bilden, ensam, langd, sekvens, type Bordssak, type Frame, type Motion} from '../editor/rorelse.ts';

const las = (namn: string) => JSON.parse(readFileSync(new URL('../rorelser/' + namn + '.json', import.meta.url), 'utf8'));

test('två spelarklipp bär två och sedan sju kort till ett gemensamt slaskklipp', () => {
  const kort = ['P4.C1','P4.C2','P5.C1','P5.C2','P5.C3','P5.C4','P5.C5'];
  const m = insamlingForUppstallning(las('lyft-viktor-kort-in'), kort);
  const [fyra, fem, slask] = delaInsamlingen(m.frames, 0, m.frames.length-1, kort);
  assert.deepEqual([fyra.plats, fem.plats, slask.plats], ['P4','P5','slask']);
  assert.deepEqual([fyra.fore.iHanden, fyra.efter.iHanden, fem.efter.iHanden, slask.efter.iSlasken], [0,2,7,7]);
  assert.equal(fyra.tillRuta, fem.franRuta);
  assert.equal(fem.tillRuta, slask.franRuta);
  assert.deepEqual(fyra.efter, fem.fore);
  assert.deepEqual(fem.efter, slask.fore);
  assert.deepEqual(slask.fore.paFilten, []);
  const forsta = m.frames.findIndex(r => r.bord?.some(b => b.plats === 'hand' && b.antal === 3));
  const huvud = m.frames.slice(forsta, fem.tillRuta + 1).map(r => r.h);
  const stracka = huvud.slice(1).reduce((sum, p, i) => sum + avstand(p, huvud[i]), 0);
  assert.ok(stracka < 0.06, 'armen tar de fem korten på plats 5 med mindre än sex centimeters huvudrörelse');
  assert.ok(slask.slappRuta! > slask.franRuta && slask.slappRuta! < slask.tillRuta);
});
const lyft = (namn: string) => ({namn, rorelse: las(namn) as Motion});
const avstand = (a: number[], b: number[]) => length(sub(a as Vec3, b as Vec3));
const bunt = (f: Frame) => f.bord?.find(b => b.plats === 'hand' || b.plats === 'lada');

test('buntens nedersta kort passerar över lådans väggar och ryms i öppningen', () => {
  const {centre, turn} = liveBox(), {width, depth, wall, height} = LIVE.box;
  const x: Vec3 = [Math.cos(turn), 0, -Math.sin(turn)], z: Vec3 = [Math.sin(turn), 0, Math.cos(turn)];
  const ram = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => add(centre, add(mul(x,u*width/2), mul(z,v*depth/2))));
  for (const namn of ['grund','camila','viktor']) {
    const mall = lyft('lyft-' + namn + '-kort-in').rorelse;
    for (const rorelse of [mall, insamlingForUppstallning(mall, ['D.C1','D.C2','P7.C1','P7.C2'])]) {
      const foljd = ensam(rorelse, 1);
      for (let n = 0; n <= 8 * (rorelse.frameCount - 1); n++) {
        const b = bunt(bilden(foljd, n / (8 * rorelse.fps)).frame);
        if (!b || b.c[1] >= height) continue;
        const yaw = b.yaw ?? 0;
        for (const [i, kort] of (b.kortlagen ?? [{x: 0, z: 0, yaw: 0}]).entries()) {
          if (b.c[1] + i*CARD.thickness >= height) continue;
          const c = add(b.c as Vec3, [Math.cos(yaw)*kort.x + Math.sin(yaw)*kort.z, 0, -Math.sin(yaw)*kort.x + Math.cos(yaw)*kort.z]);
          const horn = liveCardOutline(c, (yaw + kort.yaw) * 180/Math.PI);
          if (liveOverlap(horn, ram)) {
            assert.ok(horn.every(p => Math.abs(dot(sub(p, centre), x)) <= width/2 - wall &&
              Math.abs(dot(sub(p, centre), z)) <= depth/2 - wall), `${namn}, ruta ${n/8}, kort ${i+1} i lådväggen`);
          }
        }
      }
    }
  }
});

function fingertoppTillBunt(p: number[], b: Bordssak) {
  const [x, y, z] = sub(p as Vec3, b.c as Vec3), v = b.yaw ?? 0;
  return Math.hypot(Math.max(0, Math.abs(x * Math.cos(v) - z * Math.sin(v)) - CARD.width / 2),
    Math.max(0, Math.abs(x * Math.sin(v) + z * Math.cos(v)) - CARD.height / 2), Math.max(0, y - b.antal * CARD.thickness, -y));
}

test('vald D.C1–2 och P7.C1–2 tas med källans högra hand, i höjdordning, till en kvarliggande slaskbunt', () => {
  const adresser = ['D.C1','D.C2','P7.C1','P7.C2'];
  for (const namn of ['grund','camila','viktor']) {
    const mall = lyft('lyft-' + namn + '-kort-in'), m = insamlingForUppstallning(mall.rorelse, adresser);
    const f = ensam(m, 7), kropp = dollNamed(namn);
    assert.deepEqual(m.ankare, {borjan: 'A1', slut: 'A1S'});
    assert.ok(m.frameCount < mall.rorelse.frames.length, 'hoppa över de tomma platserna');
    assert.deepEqual(m.frames[0].bord!.map(b => b.plats), adresser);
    for (const s of ['L','R','h','g'] as const) {
      assert.deepEqual(m.frames[0][s], mall.rorelse.frames[0][s]);
      assert.deepEqual(m.frames.at(-1)![s], mall.rorelse.frames.at(-1)![s]);
    }
    const upptag: string[] = [];
    let kvar = new Set(adresser);
    const axlar = avstand(f.frames[0].R.s, f.frames[0].L.s);
    for (let i = 0; i <= (m.frameCount-1)*8; i++) {
      const {frame:r} = bilden(f, i/(8*m.fps));
      const bord = r.bord!, hand = bunt(r);
      assert.equal(bord.reduce((sum,b) => sum+b.antal, 0), 4);
      assert.equal(new Set(bord.flatMap(b => b.kortlagen!.map(k => k.id))).size, 4);
      const nu = new Set(bord.filter(b => b.plats?.includes('.')).map(b => b.plats!));
      const horn = (b: Bordssak) => liveCardOutline(b.c as Vec3, (b.yaw ?? 0)*180/Math.PI);
      if (hand?.plats === 'hand') for (const k of bord.filter(b => nu.has(b.plats!))) {
        if (liveOverlap(horn(hand),horn(k))) assert.ok(hand.c[1]+1e-8 >= k.c[1]+CARD.thickness, 'bunten går genom '+k.plats);
      }
      for (const id of kvar) if (!nu.has(id)) {
        assert.ok(hand && r.R.p.some(p => fingertoppTillBunt(p,hand) < 0.012), id);
        upptag.push(id);
      }
      kvar = nu;
      assert.ok(Math.abs(avstand(r.R.s,r.L.s)-axlar) < 0.001);
      for (const s of ['R','L'] as const) {
        const h = r[s], fel = namn + ' ruta ' + i/8;
        assert.ok(Math.abs(avstand(h.e,h.s)-kropp.upperArm) < 0.001 && Math.abs(avstand(h.w,h.e)-kropp.forearm) < 0.001, fel);
        assert.ok(dot(unit(sub(h.w as Vec3,h.e as Vec3)),unit(sub(h.p[9] as Vec3,h.w as Vec3))) > Math.cos(50*Math.PI/180), fel);
        assert.ok(armIBalenAv(r.R.s as Vec3,r.L.s as Vec3,m.hip as Vec3,h.s as Vec3,h.e as Vec3,h.w as Vec3,kropp) < BALEN.tol, fel);
        const reling=iRullen({e:h.e as Vec3,w:h.w as Vec3,p:h.p as Vec3[]},kropp);
        assert.ok(reling.arm < 0.001 && reling.hand < 0.001, fel);
      }
    }
    assert.deepEqual(upptag,['D.C1','D.C2','P7.C2','P7.C1']);
    const kallrutor=m.frames.filter(r=>r.kallruta!==undefined);
    assert.ok(kallrutor.length > 30 && kallrutor[0].bord!.some(b=>b.plats==='hand'));
    for(const r of kallrutor) for(const key of ['h','g','L'] as const) assert.deepEqual(r[key], mall.rorelse.frames[r.kallruta!][key]);
    const samling=las('samling-'+namn), vila=samling.moment.find((g:{fran:string;till:string;id:string})=>g.fran==='A1S' && g.till==='A1S' && g.id==='INSATS-VILA');
    const sek=sekvens([{...mall,rorelse:m},lyft(vila.fil)]);
    assert.equal(sek.sekvens!.skarvar[0].mm,0);
    assert.deepEqual(bunt(bilden(sek,langd(sek)).frame),bunt(m.frames.at(-1)!));
  }
});

test('tomt bord, kortets baksida och lådans tidigare innehåll följer med vid uppspelning', () => {
  const mall=las('lyft-grund-kort-in') as Motion, tom=insamlingForUppstallning(mall,[]);
  assert.ok(tom.frameCount < mall.frameCount/4);
  assert.ok(tom.frames.every(f => !f.bord?.length));
  assert.throws(()=>insamlingForUppstallning(mall,['P8.C1']));
  assert.throws(()=>insamlingForUppstallning(mall,['P7.C1','P7.C1']));
  const skjuten=las('lyft-grund-eget-c2-danilo').frames.at(-1).card;
  assert.ok(skjuten.n[1]<0);
  const f=behallKortensLagen(mall,[{plats:'D.C2',ruta:0,kort:skjuten}])!;
  const en=ensam({...mall,frames:f,frameCount:f.length},7);
  for(let i=0;i<2*f.length-1;i++) {
    const sak=bilden(en,i/(2*mall.fps)).frame.bord!;
    assert.equal(sak.flatMap(b=>b.kortlagen!).filter(k=>k.rygg).length,1);
  }
  const gammal=bunt(f.at(-1)!)!, dubbel=medKortenISlasken(f.at(-1)!,gammal).bord!;
  assert.equal(dubbel[0].antal,2);
  assert.equal(new Set(dubbel[0].kortlagen!.map(k=>k.id)).size,2);
});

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
        const rulle = iRullen({e:h.e as Vec3,w:h.w as Vec3,p:h.p as Vec3[]}, kropp);
        assert.ok(rulle.arm < 0.001 && rulle.hand < 0.001, fel);
      }
    }
    assert.equal(tagna.size, 56);
    assert.equal(bunt(f.at(-1)!)!.antal, 56);
    const egen=ensam({...m,frames:f,frameCount:f.length},7), start=f.findIndex(r=>r.kallruta!==undefined);
    assert.ok(start>0);
    for(let i=8*(start-1);i<=8*(f.length-1);i++) {
      const h=bilden(egen,i/(m.fps*8)).frame.R;
      assert.deepEqual(handFaults(h.p as Vec3[],1,boneLengths(f[0].R.p as Vec3[]),null),[],namn+' tjock bunt ruta '+i/8);
    }
  }
});
