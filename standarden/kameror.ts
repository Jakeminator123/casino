// Kamerornas namn och platsernas kameror: en spelares vy från sin insatsruta, räknad ur livebordets kamera (den enda som
// är mätt, table-live.ts LIVE_CAMERA). Rent: importerar bara standardens egna filer, ingen three.js och ingen I/O, så att
// editorns scen (dockan/editor/scen.ts kameraVy) och ett test (standarden/tester/platserna.test.ts) räknar likadant.
import {LIVE, liveFrame} from './table-live.ts';
import type {Vec3 as V3} from './space.ts';

/** Kameran från en av de sex andra platserna vid bordet; plats 4 är livebordets kamera, 'spel'. */
export type Platskamera = 'plats1' | 'plats2' | 'plats3' | 'plats5' | 'plats6' | 'plats7';
/** Kamerorna. 'spel' är livebordets kamera (mätt i filmen); de andra platsernas räknas ur den. */
export type Kamera = 'spel' | 'sida' | 'topp' | 'fri' | Platskamera;
const KAMEROR: readonly string[] = ['spel', 'sida', 'topp', 'fri', 'plats1', 'plats2', 'plats3', 'plats5', 'plats6', 'plats7'];
/** En kamera ur ett namn i en adress eller ett verktyg; 'plats4' är livebordets kamera. */
export const somKamera = (namn: string | null | undefined): Kamera | null => namn === 'plats4' ? 'spel' : KAMEROR.includes(namn ?? '') ? namn as Kamera : null;
/** Kameran för en plats 1–7 vid bordet. */
export const platskamera = (plats: number): Kamera => plats === 4 ? 'spel' : `plats${plats}` as Platskamera;
/** Platsen (1–7) en kamera står på, eller null för de kameror som inte är en spelares. */
export const kameransPlats = (k: Kamera): number | null => k === 'spel' ? 4 : k.startsWith('plats') ? Number(k.slice(5)) : null;

export type Oga = {position: V3; forward: V3};
/** Ögat flyttat runt den lodräta linjen genom `pivot`; en positiv vinkel (radianer) för det mot bildens höger. */
function runt(e: Oga, pivot: V3, vinkel: number): Oga {
  const c = Math.cos(vinkel), s = Math.sin(vinkel), vrid = (v: V3): V3 => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  const t = vrid([e.position[0] - pivot[0], e.position[1] - pivot[1], e.position[2] - pivot[2]]);
  return {position: [pivot[0] + t[0], pivot[1] + t[1], pivot[2] + t[2]], forward: vrid(e.forward)};
}
/** Ögat för en annan plats: det står till platsens punkt (`egen`) som `vy` står till plats 4:s (`fyra`), vridet runt bordet så mycket som vinkeln mellan de två punkterna sedd från `pivot`. */
function platsensOga(vy: Oga, egen: V3, fyra: V3, pivot: V3): Oga {
  const baring = (p: V3) => Math.atan2(p[0] - pivot[0], p[2] - pivot[2]), t = runt(vy, fyra, baring(egen) - baring(fyra));
  return {...t, position: [t.position[0] + egen[0] - fyra[0], t.position[1], t.position[2] + egen[2] - fyra[2]]};
}
/**
 * Ögat för plats 1–7 utom 4 (plats 4 är livebordets egen kamera, liveFrame): en spelares vy från sin insatsruta
 * (LIVE.betMarks, plats 1 närmast skon; Jakob 2026-11-27: "en vinkel från ... insatsplaceringssymboler"): livebordets kamera
 * vriden kring lodlinjen genom mitten av livebordets kant så mycket som platsens insatsruta ligger vid sidan av plats 4:s,
 * sett därifrån, och flyttad så att den står till sin ruta som livebordets kamera står till plats 4:s: lika högt, lika
 * långt, lika brant och med samma lins, utan rullningen (-0,16 grader).
 */
export function platsensKamera(plats: number): Oga {
  const lf = liveFrame();
  return platsensOga({position: lf.position, forward: lf.forward}, LIVE.betMarks[plats - 1] as V3, LIVE.betMarks[3] as V3, LIVE.edge as V3);
}
