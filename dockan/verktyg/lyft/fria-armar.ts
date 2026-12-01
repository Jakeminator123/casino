import {add, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {arm, turned} from '../../kropp/body.ts';
import type {Doll} from '../../kropp/doll.ts';
import {jamnVag, mjuk} from '../../kropp/lyft.ts';
import {armIBalenAv, balenI, iRullen} from './armen.ts';
import {r4, type Frame} from './smasaker.ts';

// Välj armbågens närmaste ställning kring axel–handled som ger plats åt bålen,
// bordskanten och handledens böjning. Handen och dess kontaktpunkt ligger kvar.
export function frigoraArmar(frames: Frame[], docka: Doll, hip: Vec3, arv = false): void {
  for (const sida of ['R', 'L'] as const) {
    const forsta = frames[0], sista = frames.at(-1)!, start = forsta[sida], slut = sista[sida];
    const startBal = armIBalenAv(forsta.R.s, forsta.L.s, hip, start.s, start.e, start.w, docka);
    const slutBal = armIBalenAv(sista.R.s, sista.L.s, hip, slut.s, slut.e, slut.w, docka);
    const vinkel = (w: Vec3, e: Vec3, fram: Vec3) => Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(w, e)), fram))));
    const startVinkel = vinkel(start.w, start.e, unit(sub(start.p[9], start.p[0])));
    const slutVinkel = vinkel(slut.w, slut.e, unit(sub(slut.p[9], slut.p[0])));
    const rutor = frames.map(f => {
      const h = f[sida], fram = unit(sub(h.p[9], h.p[0]));
      const kropp = balenI(f.R.s, f.L.s, hip, docka);
      const linje = unit(sub(h.w, h.s)), fore = sub(h.e, h.s);
      const bage = (v: number) => r4(add(h.s, turned(fore, linje, v)));
      const balGrans = arv ? Math.max(0.003, startBal, slutBal) : 0.003;
      const handledGrans = arv ? Math.max(49 * Math.PI / 180, startVinkel, slutVinkel) : 49 * Math.PI / 180;
      const fel = (e: Vec3) => {
        const bal = armIBalenAv(f.R.s, f.L.s, hip, h.s, e, h.w, docka, kropp);
        const rulle = iRullen({...h, e}, docka).arm;
        const handled = vinkel(h.w, e, fram);
        return Math.max(0, bal - balGrans, rulle, (handled - handledGrans) * 0.15);
      };
      return {bage, fel, h};
    });
    if (rutor.every(r => r.fel(r.h.e) <= 0)) continue;
    // Rättningen väljs för hela rörelsen. Då tar armbågen samma väg runt
    // kroppen i intilliggande rutor och börjar och slutar i det givna ankaret.
    const steg = 3 * Math.PI / 180;
    const kost = rutor.map(r => Array.from({length: 120}, (_, i) => {
      const e = r.bage(i * steg);
      return (length(sub(e, r.h.e)) / 0.04) ** 2 + r.fel(e) * 45000;
    }));
    const val = jamnVag(kost, arv ? 2 : 0.5, {forsta: 0, sista: 0});
    for (let t = 1; t < frames.length - 1; t++) {
      if (val[t]) frames[t][sida] = {...rutor[t].h, e: rutor[t].bage(val[t] * steg)};
    }
  }
}

/** En svans från ett radkort har givens handled och fingrar även om dess
 * ingång eller nästa handbyte har en äldre kroppskrock. När högern annars skulle
 * gå djupare in i bålen vänder sig dockan mot handen kring vänster axel. */
export function anpassaRadsvans(byggda: Frame[], docka: Doll, hip: Vec3): {frames: Frame[]; balVridGrader: number} {
  const frames = byggda.map(f => ({...f})), N = frames.length;
  const djup = frames.map(f => armIBalenAv(f.R.s, f.L.s, hip, f.R.s, f.R.e, f.R.w, docka));
  const gran = Math.max(0.005, djup[0], djup[N - 1]);
  let mest = 0;
  if (Math.max(...djup) > gran + 0.003) {
    for (let t = 1; t < N - 1; t++) {
      const f = frames[t], h = f.R, ton = mjuk(t / 6) * mjuk((N - 1 - t) / 6);
      const vrid = ton * Math.min(0.50, Math.max(0, (djup[t] - gran + 0.002) * 16));
      if (!vrid) continue;
      const s = r4(add(f.L.s, turned(sub(h.s, f.L.s), [0, 1, 0], vrid)));
      f.h = r4(add(f.h, mul(sub(s, h.s), 0.5)));
      f.R = {...h, s, e: r4(arm(s, h.w, sub(h.e, h.s), docka).elbow)};
      mest = Math.max(mest, vrid);
    }
  }
  frigoraArmar(frames, docka, hip, true);
  return {frames, balVridGrader: Math.round(mest * 1800 / Math.PI) / 10};
}
