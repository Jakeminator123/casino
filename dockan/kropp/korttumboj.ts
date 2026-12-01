import {CARD} from '../../standarden/space.ts';

const mjukt = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};
const avtoning = (v: number) => (Math.abs(v) < 1 ? (1 + Math.cos(Math.PI * v)) / 2 : 0);

/** I Danilos kortvändning stryker kortets vita kortände över den vänstra
 * tumdynan. Pilhöjden är passad mot dockans tumhud. Källan mäter när kortet
 * vänds, och hela ytan är åter plan innan det lägger sig på filten. */
export function tumbojensDjup(tumfas?: number): number {
  if (tumfas === undefined) return 0;
  const t = 11 * tumfas;
  return 0.0014 * mjukt((t - 2) / 1.9) * mjukt((6.3 - t) / 1.5);
}

/** Lokal y-höjd i meter relativt kortets plan; x = normal × långsida,
 * z = längs kortet. På övriga kanter och på den plana delen är den noll. */
export function kortkantshojd(x: number, z: number, tumfas?: number): number {
  return -tumbojensDjup(tumfas) * avtoning((x + 0.02) / 0.011) * avtoning((z + CARD.height / 2) / 0.016);
}

/** Närmaste punkt i den rundade papperskonturen, sett rakt mot kortet. */
export function punktPaKortet(x: number, z: number): [number, number] {
  const r = CARD.corner, w = CARD.width / 2 - r, h = CARD.height / 2 - r;
  const u = Math.max(-w, Math.min(w, x)), v = Math.max(-h, Math.min(h, z));
  const d = Math.hypot(x - u, z - v);
  return d > r ? [u + (x - u) * r / d, v + (z - v) * r / d] : [x, z];
}

/** Mäter från en punkt till papprets båda ytor och ytterkant. Böjda kort har
 * samma rundade hörn och lokala höjd som de ritade trianglarna. */
export function avstandTillPappret(px: number, y: number, pz: number, tumfas?: number) {
  let [u, v] = tumfas === undefined
    ? [Math.max(-CARD.width / 2, Math.min(CARD.width / 2, px)), Math.max(-CARD.height / 2, Math.min(CARD.height / 2, pz))]
    : punktPaKortet(px, pz);
  const avstand = (x: number, z: number) =>
    Math.hypot(x - px, z - pz, Math.max(0, Math.abs(y - kortkantshojd(x, z, tumfas)) - CARD.thickness / 2));
  let minst = avstand(u, v);
  // En lutande ytas närmaste punkt kan ligga bredvid projektionen. På platta
  // ytor ger projektionen avståndet direkt, även utanför den rundade kanten.
  if (tumbojensDjup(tumfas) && Math.abs(u + 0.020) < 0.015 && v < -CARD.height / 2 + 0.020) {
    for (let steg = 0.002; steg >= 0.00001; steg /= 2) {
      const mittX = u, mittZ = v;
      for (const dx of [-steg, 0, steg]) for (const dz of [-steg, 0, steg]) {
        const [q, r] = punktPaKortet(mittX + dx, mittZ + dz);
        const a = avstand(q, r);
        if (a < minst) { minst = a; u = q; v = r; }
      }
    }
  }
  return {sida: y - kortkantshojd(u, v, tumfas), avstand: minst};
}
