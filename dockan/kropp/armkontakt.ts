// Samma kropp och bord mäts när rörelserna byggs och när uppspelaren anpassar en insamling.
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {LIVE} from '../../standarden/table-live.ts';
import type {Doll} from './doll.ts';
import {BALL, skivan, underarmLuft} from './lyft.ts';

const lerp = (a: Vec3, b: Vec3, t: number) => add(a, mul(sub(b, a), t));
const mitt = (a: Vec3, b: Vec3) => mul(add(a, b), 0.5);

/** Bordets överkant under en punkt (meter över filten): filten, och bakom dess kant mot dealern rullen (kropp/lyft.ts skivan). Bakom rullen finns inget bord. */
export const bordetUnder = (p: Vec3) => skivan({kantZ: LIVE.edge[2], skivaY: 0}, p[0], p[2]) ?? -Infinity;
/**
 * SPÄRREN MOT RELINGEN, som lyft-kolla.ts och testerna mäter den: hur djupt en arm (en rutas R eller L) går i rullen vid
 * dealerns kant (meter; 0 och under: fritt, -Infinity: aldrig över den). `hand`: handens punkter med sin tjocklek, och
 * handloven under handleden (18,5 mm), där de är över rullen (i filten prövas de av de andra spärrarna). `arm`:
 * underarmen med modellens tjocklek över filten och rullen (kropp/lyft.ts underarmLuft, byggets mått utan luft), och den
 * femtedel närmast handleden, som får ligga på filten, med handlovens tjocklek över rullen.
 */
export function iRullen(l: {e: Vec3; w: Vec3; p: Vec3[]}, doll: Doll): {hand: number; arm: number} {
  const over = (p: Vec3, tjock: number) => { const b = bordetUnder(p); return b > 0 ? b - (p[1] - tjock) : -Infinity; };
  const hand = Math.max(over(l.w, 0.0185), ...l.p.map((p, k) => over(p, BALL(k))));
  const narmast = Math.max(...[0.8, 0.85, 0.9, 0.95].map(u => over(lerp(l.e, l.w, u), 0.0185)));
  return {hand, arm: Math.max(narmast, -underarmLuft(l.e, l.w, {z: LIVE.edge[2], y: 0, radie: doll.forearmSkin, luft: 0, handen: 0.2, rulle: true}))};
}
/** Armen mot bålen (som dockan/editor/kroppens-granser.ts GRANS): armen räknas så tjock av den ritade, överarmens tredjedel närmast axeln prövas inte (den sitter i axeln), och 5 mm räknas inte. */
export const BALEN = {armTjocklek: 0.85, hoppaOver: 1 / 3, tol: 0.005};
/**
 * Hur djupt en kula med radien `r` kring punkten `p` går in i bålen (meter; under 0 utanför). Bålen som scenen ritar den:
 * dockans profil (doll.ts shape.trunk) vriden kring linjen från höften till axlarnas (`R`, `L`)
 * mitt, lika bred som axlarna, djupet en andel av bredden. Samma sak som editorns granskaGrund mäter på huden, på den
 * ritade kroppen i stället: ett mått nära, inte samma tal.
 */
export function iBalen(R: Vec3, L: Vec3, hip: Vec3, p: Vec3, r: number, doll: Doll): number { return balenI(R, L, hip, doll)(p, r); }
/**
 * Bålen i en ruta (iBalen), ställd en gång för axlarna `R`, `L` och höften: svaret mäter hur djupt en kula med radien `r`
 * kring `p` går in i den. Armbågens val prövar tusentals punkter mot samma bål i varje ruta.
 */
export function balenI(R: Vec3, L: Vec3, hip: Vec3, doll: Doll): (p: Vec3, r: number) => number {
  const tr = doll.shape.trunk; if (tr.kind !== 'profile') return () => -Infinity;
  const across = sub(L, R), wide = length(across), ax = unit(across), up0 = sub(mitt(R, L), hip), tall = length(up0), az = unit(cross(ax, unit(up0))), ay = cross(az, ax), pr = tr.profile;
  // (varje punkt räknas tal för tal som förut: grunddockans rörelser ska bli desamma)
  return (p, r) => { const d = sub(p, hip), u = dot(d, ax) / wide, v = dot(d, ay) / tall, z = dot(d, az) / (wide * tr.deep);
    if (v < pr[0][0] || v > pr[pr.length - 1][0]) return -Infinity;
    let rd = 0; for (let i = 1; i < pr.length; i++) if (v <= pr[i][0]) { rd = pr[i - 1][1] + (pr[i][1] - pr[i - 1][1]) * (v - pr[i - 1][0]) / (pr[i][0] - pr[i - 1][0]); break; }
    const phi = Math.atan2(z, u); return (rd - Math.hypot(u, z)) * wide * Math.hypot(Math.cos(phi), tr.deep * Math.sin(phi)) + r; };
}
/** Hur djupt armen axel `s`, armbåge `e`, handled `w` går in i bålen (meter; under 0 går den fritt), med dockans armtjocklek. lyft-kolla.ts mäter med det. */
export function armIBalenAv(R: Vec3, L: Vec3, hip: Vec3, s: Vec3, e: Vec3, w: Vec3, doll: Doll, inne = balenI(R, L, hip, doll)): number {
  const S = doll.shape; let mest = -Infinity;
  for (let i = 0; i <= 12; i++) { const f = BALEN.hoppaOver + (1 - BALEN.hoppaOver) * i / 12; mest = Math.max(mest, inne(lerp(s, e, f), (S.upperArmRadius[0] + (S.upperArmRadius[1] - S.upperArmRadius[0]) * f) * BALEN.armTjocklek)); }
  for (let i = 0; i <= 12; i++) { const f = i / 12; mest = Math.max(mest, inne(lerp(e, w, f), (S.forearmRadius[0] + (S.forearmRadius[1] - S.forearmRadius[0]) * f) * BALEN.armTjocklek)); }
  return mest;
}
