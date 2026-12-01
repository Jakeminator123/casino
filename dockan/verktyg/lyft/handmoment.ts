// Hela filmspåret på dockan. I ett bordsmoment läggs filmens handform på
// dockans ben. Vid hållpunkten följer den synliga dynan föremålet medan
// de övriga fingrarna följer filmen så långt handen och föremålet tillåter.
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE, liveBox} from '../../../standarden/table-live.ts';
import {arm} from '../../kropp/body.ts';
import {dollFrame, type Doll} from '../../kropp/doll.ts';
import {axesOf, between, local, nypMedTummen, placed, swung} from '../../kropp/hand-pose.ts';
import {handFaults} from '../../kropp/hand-rule.ts';
import {BALL, formMellan, jamnVag, mjuk} from '../../kropp/lyft.ts';
import {armbageSvang, armIBalenAv, balenI, iRullen, lodratt} from './armen.ts';
import {fonster} from './fler.ts';
import {paKortet} from './kortet.ts';
import {lerp, mitt, r4, UP, type Frame, type Kort, type Limb, type Lyft, type Sida} from './smasaker.ts';
import type {Bordssak} from './bordsgester.ts';

type Ruta = Frame & {bord?: Bordssak[]};
type Handmoment = 'VAND-EGET' | 'KORT-IN';
type Kontakt = {vikt: number; punkt: number; nyp: boolean; ytor: Kort[]};

function kontakt(id: Handmoment, F: Ruta[], t: number, sida: Sida, vander: {tar: number; lamnar: number}): Kontakt {
  const f = F[t];
  if (id === 'VAND-EGET') {
    const vikt = sida === 'R' ? 0 : mjuk((t - vander.tar + 12) / 12) * mjuk((vander.lamnar + 12 - t) / 12);
    return {vikt, punkt: 12, nyp: vikt > 0, ytor: [f.card]};
  }
  const b = f.bord?.find((h) => h.plats === 'hand' || h.plats === 'lada');
  if (!b) return {vikt: sida === 'R' ? mjuk((t - vander.tar + 10) / 10) : 0, punkt: 12, nyp: false, ytor: []};
  const l: Vec3 = [Math.sin(b.yaw ?? 0), 0, Math.cos(b.yaw ?? 0)];
  const ytor = [
    {c: b.c, l, n: UP},
    {c: add(b.c, [0, b.antal * CARD.thickness, 0]), l, n: UP}
  ];
  const yta = ytor;
  if (sida === 'L') return {vikt: 0, punkt: 12, nyp: false, ytor: yta};
  if ((b.tumgrepp ?? 0) > 0.98 || b.plats === 'lada')
    return {vikt: b.plats === 'hand' ? 1 : (b.tumgrepp ?? 0), punkt: 8, nyp: (b.tumgrepp ?? 0) > 0, ytor: yta};
  const h = f.R,
    luft = (i: number) => Math.min(...ytor.map((k) => length(sub(h.p[i], paKortet(k, h.p[i], 0))) - BALL(i)));
  const punkt = [8, 12, 16, 20].reduce((i, j) => (luft(i) <= luft(j) ? i : j));
  return {vikt: 1, punkt, nyp: false, ytor: yta};
}

function handbild(
  doll: Doll,
  s: Vec3,
  bas: Limb,
  matt: Limb,
  sida: Sida,
  k: Kontakt,
  andel: number,
  handledAndel: number
): Limb {
  const sign = sida === 'R' ? 1 : -1;
  const ab = axesOf(bas.p, sign),
    am = axesOf(matt.p, sign);
  const a = between(ab, am, andel),
    q = formMellan(local(bas.p, ab), local(matt.p, am), andel);
  const rel = placed(q, a, [0, 0, 0]),
    fri = lerp(bas.w, matt.w, handledAndel);
  const w = lerp(fri, sub(bas.p[k.punkt], rel[k.punkt]), k.vikt),
    p = rel.map((v) => add(w, v));
  const mal = k.nyp ? lerp(p[4], bas.p[4], k.vikt) : p[4];
  const hand = k.nyp && andel > 0.0001 ? nypMedTummen(p, mal, sub(p[2], p[1])) : p;
  const pol = lerp(sub(bas.e, bas.s), sub(matt.e, matt.s), andel);
  return {s: r4(s), e: r4(arm(s, w, pol, doll).elbow), w: r4(w), p: hand.map(r4), k: bas.k};
}

const lada = liveBox(),
  ut: Vec3 = [Math.cos(lada.turn), 0, -Math.sin(lada.turn)],
  langs: Vec3 = [Math.sin(lada.turn), 0, Math.cos(lada.turn)];
function tillLadvagg(p: Vec3) {
  const d = sub(p, lada.centre),
    x = Math.abs(dot(d, ut)),
    z = Math.abs(dot(d, langs)),
    w = LIVE.box.width / 2,
    h = LIVE.box.depth / 2,
    y = Math.max(0, p[1] - LIVE.box.height);
  return Math.min(Math.hypot(x - w, Math.max(0, z - h), y), Math.hypot(z - h, Math.max(0, x - w), y));
}

// Vinkeln räknas från lodlinjen i alla rutor. Två lokalt goda armbågar kan
// annars växla sida runt en nästan stilla handled precis när greppet ändras.
function armarGenomKlippet(frames: Ruta[], doll: Doll, hip: Vec3, insamling?: Lyft) {
  const steg = Math.PI / 60;
  const samlat = frames.findIndex(f => f.bord?.some(b => b.plats === 'hand') && !f.bord.some(b => /^(?:D|P\d)$/.test(b.plats ?? '')));
  const ladan = frames.findIndex(f => f.bord?.some(b => b.plats === 'lada'));
  for (const sida of ['R', 'L'] as const) {
    const rutor = frames.map((f, t) => {
      const h = f[sida],
        inne = balenI(f.R.s, f.L.s, hip, doll),
        fram = unit(sub(h.p[9], h.w));
      const led = unit(sub(h.w, h.s)),
        lod = lodratt(led),
        mot = sub(h.e, h.s);
      const eget = (Math.round(Math.atan2(dot(mot, cross(led, lod)), dot(mot, lod)) / steg) + 120) % 120;
      let mal = h.e;
      let fall = h.e[1], ton = 0, lyfter = 0;
      const matt = sida === 'R' ? insamling?.frames[t]?.R : null;
      if (matt && samlat >= 0 && ladan > samlat) {
        ton = mjuk((t - samlat + 9) / 9) * (1 - mjuk((t - ladan) / 9));
        const pol = swung(sub(matt.e, matt.s), unit(sub(matt.w, matt.s)), led);
        mal = lerp(h.e, arm(h.s, h.w, pol, doll).elbow, ton);
        const relativ = h.s[1] + doll.upperArm * unit(sub(matt.e, matt.s))[1];
        lyfter = mjuk((matt.w[1] - 0.025) / 0.045);
        const absolut = matt.e[1] < matt.s[1] ? Math.min(h.s[1], matt.e[1]) : matt.e[1];
        fall = relativ + lyfter * (absolut - relativ);
      }
      const lagen = Array.from({length: 120}, (_, i) => armbageSvang(h.s, h.w, i * steg, doll));
      const fallskala = 0.021 - lyfter * 0.0185;
      const kost = lagen.map((e) => {
        const bal = armIBalenAv(f.R.s, f.L.s, hip, h.s, e, h.w, doll, inne),
          rulle = iRullen({...h, e}, doll).arm;
        const v = Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(h.w, e)), fram))));
        return (
          (length(sub(mal, e)) / 0.04) ** 2 + ton * ((e[1] - fall) / fallskala) ** 2 +
          (insamling && sida === 'R' && ton > 0 ? 450000 : 45000)
            * Math.max(0, bal - (ton > 0 ? 0.0005 : 0.0025), rulle, (v - (49 * Math.PI) / 180) * 0.15)
        );
      });
      return {eget, lagen, kost};
    });
    const val = jamnVag(
      rutor.map((r) => r.kost),
      // Vid avlyftet vrider högern handflatan från filten mot lådan.
      // Fördela armbågens vridning över flera rutor runt den låsta handleden.
      insamling && sida === 'R' ? 8 : 1.5,
      {forsta: rutor[0].eget, sista: rutor.at(-1)!.eget}
    );
    for (let i = 1; i < frames.length - 1; i++) frames[i][sida] = {...frames[i][sida], e: r4(rutor[i].lagen[val[i]])};
  }
}

function laglig(doll: Doll, h: Limb, sida: Sida, k: Kontakt, skuldror: {R: Vec3; L: Vec3}, hip: Vec3, id: Handmoment, fall = 0) {
  if (length(sub(h.w, h.s)) > (doll.upperArm + doll.forearm) * 0.989) return false;
  const sign = sida === 'R' ? 1 : -1,
    kollar = k.ytor.length ? k.ytor : [null];
  if (kollar.some((kort) => handFaults(h.p, sign, null, kort).some((e) => e.kind !== 'ordning' && e.kind !== 'grannen')))
    return false;
  if (iRullen(h, doll).hand > 0.0005 || h.w[1] < 0.0175) return false;
  if (id === 'KORT-IN' && h.p.some((p, i) => tillLadvagg(p) < BALL(i) - 0.0005)) return false;
  const inne = balenI(skuldror.R, skuldror.L, hip, doll),
    fram = unit(sub(h.p[9], h.w));
  const fri = (e: Vec3) =>
    (!fall || e[1] <= h.s[1] - fall) &&
    iRullen({...h, e}, doll).arm < 0.0007 &&
    armIBalenAv(skuldror.R, skuldror.L, hip, h.s, e, h.w, doll, inne) < (fall ? 0.0005 : 0.004) &&
    dot(unit(sub(h.w, e)), fram) > Math.cos((49 * Math.PI) / 180);
  if (fri(h.e)) return true;
  for (let steg = -170; steg <= 180; steg += 10) if (fri(armbageSvang(h.s, h.w, (steg * Math.PI) / 180, doll))) return true;
  return false;
}

export function sattHandmoment(id: Handmoment, bas: Ruta[], film: Lyft, doll: Doll, vander: {tar: number; lamnar: number}) {
  if (film.frames.length > bas.length) throw Error(id + ' har fler rutor i kroppsspåret än i rörelsen');
  const hip = dollFrame(doll).hip,
    nf = film.frames.length,
    matta = fonster(doll, film, {frame: bas[0], hip}, {frame: bas[nf - 1], hip}).concat(bas.slice(nf)),
    n = bas.length;
  const ut: Ruta[] = bas.map(f => ({...f}));
  const val: Record<Sida, number[]> = {R: [], L: []};
  const handleder: Record<Sida, number[]> = {R: [], L: []};
  const kropp: number[] = [];
  const data = bas.map((b, t) => {
    const m = matta[t],
      ref = lerp(mitt(bas[0].R.s, bas[0].L.s), mitt(bas.at(-1)!.R.s, bas.at(-1)!.L.s), mjuk(t / (n - 1)));
    const luta = sub(mitt(b.R.s, b.L.s), ref);
    const skuldror = (k: number) => ({R: lerp(b.R.s, add(m.R.s, luta), k), L: lerp(b.L.s, add(m.L.s, luta), k)});
    const K = {R: kontakt(id, bas, t, 'R', vander), L: kontakt(id, bas, t, 'L', vander)};
    const samlatPaFilten = id === 'KORT-IN' && b.bord?.length === 1 && b.bord[0].plats === 'hand' && b.bord[0].c[1] < 0.001;
    const kallarm = film.frames[t]?.R;
    const fall = samlatPaFilten && kallarm ? Math.max(0, -unit(sub(kallarm.e, kallarm.s))[1] * doll.upperArm * 0.55) : 0;
    const ler = (sida: Sida, k: number, kg: number, handled = k) =>
      handbild(doll, skuldror(kg)[sida], b[sida], m[sida], sida, K[sida], k, handled);
    const ok = (sida: Sida, k: number, kg: number, handled = k) => {
      const h = ler(sida, k, kg, handled);
      if (K[sida].nyp && K[sida].vikt === 1 && length(sub(h.p[4], b[sida].p[4])) > 0.0007) return false;
      // De skymda ytterbenens riktning avgör på vilken sida av papperet
      // huden ligger, även om båda fingertopparna når samma punkt.
      if (id === 'KORT-IN' && K[sida].nyp && K[sida].vikt === 1 &&
          [3,7].some(j => length(sub(h.p[j], b[sida].p[j])) > 0.0007)) return false;
      return laglig(doll, h, sida, K[sida], skuldror(kg), hip, id, sida === 'R' ? fall : 0);
    };
    return {skuldror, K, ler, ok};
  });
  const mjuka = (v: number[]) => {
    for (let i = 1; i < n; i++) v[i] = Math.min(v[i], v[i - 1] + 0.09);
    for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], v[i + 1] + 0.09);
  };
  for (const d of data) {
    let k = 0;
    for (let i = 1; i <= 8; i++) {
      if (!(['L', 'R'] as const).every((side) => d.ok(side, 0, i / 8))) break;
      k = i / 8;
    }
    kropp.push(Math.max(0, k));
  }
  mjuka(kropp);
  for (const sida of ['R', 'L'] as const) {
    for (let t = 0; t < n; t++) {
      const d = data[t],
        kg = kropp[t];
      let k = 0;
      for (let i = 1; i <= 16; i++) {
        if (!d.ok(sida, i / 16, kg)) break;
        k = i / 16;
      }
      val[sida].push(Math.max(0, k));
    }
    mjuka(val[sida]);
    // En fri handled får gå hela sin filmbana även när de synliga fingrarna
    // behöver rätas. Vid kontakt har föremålet företräde för handens läge.
    for (let t = 0; t < n; t++) {
      const d = data[t],
        form = val[sida][t];
      let w = form;
      if (d.K[sida].vikt < 1)
        for (let i = 16; i / 16 > form; i--) {
          if (d.ok(sida, form, kropp[t], i / 16)) {
            w = i / 16;
            break;
          }
        }
      handleder[sida].push(w);
    }
    mjuka(handleder[sida]);
    // Granska också de punkter spelaren tecknar mellan filmens 30 bilder
    // i sekunden. Ett spetsigt nyp kan annars skära kortet eller grannfingret
    // bara emellan, även när båda filmrutorna håller.
    for (let varv = 0; varv < 10; varv++) {
      for (let t = 1; t < n - 1; t++) ut[t][sida] = data[t].ler(sida, val[sida][t], kropp[t], handleder[sida][t]);
      const sanka = new Set<number>();
      for (let t = 0; t < n - 1; t++) {
        if (!val[sida][t] && !val[sida][t + 1]) continue;
        const a = ut[t][sida],
          b = ut[t + 1][sida],
          A = data[t].K[sida].ytor,
          B = data[t + 1].K[sida].ytor;
        const fokusera = id === 'VAND-EGET' || (data[t].K[sida].nyp && data[t + 1].K[sida].nyp);
        for (let i = 1; i < 8; i++) {
          const k = i / 8,
            p = a.p.map((q, j) => lerp(q, b.p[j], k));
          const ytor =
            fokusera && A.length && B.length
              ? A.map((v, j) => ({c: lerp(v.c, B[j].c, k), n: unit(lerp(v.n, B[j].n, k)), l: unit(lerp(v.l, B[j].l, k))}))
              : [null];
          if (
            ytor.some((kort) =>
              handFaults(p, sida === 'R' ? 1 : -1, null, kort).some((e) => e.kind !== 'ordning' && e.kind !== 'grannen')
            )
          ) {
            sanka.add(t);
            sanka.add(t + 1);
            break;
          }
        }
      }
      if (!sanka.size) break;
      for (const i of sanka) {
        val[sida][i] = Math.max(0, val[sida][i] - 0.0625);
        handleder[sida][i] = Math.max(0, handleder[sida][i] - 0.0625);
      }
      mjuka(val[sida]);
      mjuka(handleder[sida]);
    }
    for (let t = 1; t < n - 1; t++) ut[t][sida] = data[t].ler(sida, val[sida][t], kropp[t], handleder[sida][t]);
  }
  // Axlarna följer den del av filmens rörelse som kroppen kan nå med bibehållen
  // handkontakt. Lägg filmens huvud och blick relativt de slutliga axlarna.
  for (let t = 1; t < n - 1; t++) {
    const f = ut[t], matt = matta[t];
    const flytt = sub(mitt(f.R.s, f.L.s), mitt(matt.R.s, matt.L.s));
    ut[t] = {...f, h: r4(add(matt.h, flytt)), g: r4(add(matt.g, flytt)),
      ...(matt.hv ? {hv: r4(add(matt.hv, flytt))} : {}), ht: matt.ht, a: matt.a};
  }
  ut[0] = bas[0];
  ut[n - 1] = bas[n - 1];
  armarGenomKlippet(ut, doll, hip, id === 'KORT-IN' ? film : undefined);
  return {frames: ut, val, handleder, kropp};
}
