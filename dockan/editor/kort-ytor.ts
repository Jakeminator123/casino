import * as T from 'three';
import {CARD} from '../../standarden/space.ts';

// Det röda trycket innanför papprets vita kant, mätt på skons frontkort i
// live-bj/data/uppsattning.json, shoe.card_when_drawn.pattern_mm.
export const RYGGTRYCK = {bredd: 0.0517, langd: 0.0778};

/** I ett vanligt klipp ersätts bara första bladet av editorns rörliga kort.
 * När det är ett rått källsegment visas enbart kort som mätningen såg. */
export const doltSkokort = (namn: string, alla = false) => namn === 'sko_kort_1' || (alla && namn.startsWith('sko_kort'));

/** I Blenders sko består varje blad av en tryckt yta med UV i ett 52-kortsark
 * och en papperskant. De fyra bladen bakom editorns frontkort får samma tryck
 * i hela sin egen UV-yta, även där man kan se dem snett utanför frontkortet. */
export function tryckISkon(sko: T.Object3D, rygg: T.Material, kant: T.Material) {
  for (let nr = 2; nr <= 5; nr++)
    sko.getObjectByName('sko_kort_' + nr)?.traverse((o) => {
      const m = o as T.Mesh;
      if (!m.isMesh || Array.isArray(m.material)) return;
      if (m.material.name !== 'kort') {
        m.material = kant;
        return;
      }
      const g = m.geometry.clone(),
        p = g.getAttribute('position'),
        uv = g.getAttribute('uv');
      for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / CARD.width, 0.5 + p.getZ(i) / CARD.height);
      m.geometry = g;
      m.material = rygg;
    });
}

/** Båda sidorna och den smala pappranden har samma rundade ytterkontur.
 * Filmen använder den fulla kortbredden inklusive den vita kanten. */
export function kortytor() {
  const nx = 32,
    ny = 44,
    w = CARD.width / 2,
    h = CARD.height / 2,
    r = CARD.corner;
  const plan = new T.PlaneGeometry(CARD.width, CARD.height, nx, ny);
  const p = plan.getAttribute('position'),
    uv = plan.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i);
    const dx = Math.max(0, Math.abs(x) - w + r),
      dy = Math.max(0, Math.abs(y) - h + r),
      d = Math.hypot(dx, dy);
    if (d > r) {
      x = Math.sign(x) * (w - r + (dx * r) / d);
      y = Math.sign(y) * (h - r + (dy * r) / d);
      p.setXY(i, x, y);
    }
    uv.setXY(i, 0.5 + x / CARD.width, 0.5 + y / CARD.height);
  }
  const fram = plan
    .clone()
    .rotateX(-Math.PI / 2)
    .translate(0, CARD.thickness / 2, 0);
  const rygg = plan
    .clone()
    .rotateX(Math.PI / 2)
    .translate(0, -CARD.thickness / 2, 0);
  const ring: number[] = [];
  for (let j = 0; j < nx; j++) ring.push(j);
  for (let i = 0; i < ny; i++) ring.push(i * (nx + 1) + nx);
  for (let j = nx; j > 0; j--) ring.push(ny * (nx + 1) + j);
  for (let i = ny; i > 0; i--) ring.push(i * (nx + 1));
  const kanter: number[] = [],
    index: number[] = [];
  ring.forEach((v, i) => {
    const x = p.getX(v),
      z = -p.getY(v),
      j = 2 * i,
      nasta = 2 * ((i + 1) % ring.length);
    kanter.push(x, CARD.thickness / 2, z, x, -CARD.thickness / 2, z);
    index.push(j, nasta, nasta + 1, j, nasta + 1, j + 1);
  });
  const kant = new T.BufferGeometry();
  kant.setAttribute('position', new T.Float32BufferAttribute(kanter, 3));
  kant.setIndex(index);
  kant.computeVertexNormals();
  plan.dispose();
  return {fram, rygg, kant};
}
