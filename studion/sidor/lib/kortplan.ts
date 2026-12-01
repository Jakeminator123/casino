import { CARD, cardCorners } from "../../../standarden/space.ts";
import { LIVE } from "../../../standarden/table-live.ts";
import type { Docka } from "./schemat.ts";

export type Kortplats = Docka["platser"][number];
const mm = 1000;
const { felt, rail } = LIVE;
const radie = felt.radius * mm, bredd = rail.width * mm;
const mittX = felt.centre[0] * mm, bakkant = felt.edgeZ * mm;
const halvKant = Math.sqrt(felt.radius ** 2 - (felt.edgeZ - felt.centre[2]) ** 2) * mm;

/** En ritenhet är en millimeter både åt höger och fram mot spelarna. */
export const kortplan = {
  x: mittX - radie - bredd, z: bakkant - bredd,
  bredd: 2 * (radie + bredd), djup: (felt.centre[2] + felt.radius - felt.edgeZ) * mm + 2 * bredd,
  filt: `M ${mittX - halvKant} ${bakkant} H ${mittX + halvKant} A ${radie} ${radie} 0 0 1 ${mittX - halvKant} ${bakkant} Z`,
  reling: bredd,
  kortbredd: CARD.width * mm, kortlangd: CARD.height * mm, hornradie: CARD.corner * mm,
};

/** SVG:s båda axlar följer de verkliga kortkanterna från samma hörn som Dockan. */
export function kortmatris(p: Kortplats): [number, number, number, number, number, number] {
  const [a, b, , d] = cardCorners([p.x, 0, p.z], p.vinkel);
  return [(b[0]-a[0])/CARD.width, (b[2]-a[2])/CARD.width,
    (d[0]-a[0])/CARD.height, (d[2]-a[2])/CARD.height, a[0]*mm, a[2]*mm];
}

export function platsmarke(p: Kortplats) {
  const marke = LIVE.betMarks[Number(p.plats) - 1];
  const x = marke ? marke[0] : p.x, z = marke ? marke[2] : felt.edgeZ;
  return {left: `${100 * (x*mm-kortplan.x)/kortplan.bredd}%`, top: `${100 * (z*mm-kortplan.z)/kortplan.djup}%`};
}

/** Samma staplingsordning som när editorn öppnar valda bordskort. */
export function kortIOrdning(platser: readonly Kortplats[]) {
  return [...platser].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
