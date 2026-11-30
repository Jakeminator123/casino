// The counting behind kortet-mot-dockan.ts: which pixels have the key card's colours, the card's outline and measures
// from such pixels, and what differs between the doll's card and the film's in the same moment. Pure: no files, no
// ffmpeg, no camera, so that a test (domen/tester/kortmatt.test.ts) can count on small drawn masks.
//
// The colours are the editor's key look (dockan/editor/scen.ts NYCKEL): green background and table, the card's back
// red (or the tracer card's yellow) inside a white margin, its front white inside a turquoise frame with a pink mark.
// A measure is taken on the coloured field alone (the back's red or yellow; the front's white, frame and mark), the
// same way in both films. Lengths are pixels of the film, areas square pixels.

export const ANNAT = 0, GRON = 1, RYGG = 2, VIT = 3, RAM = 4, MARKE = 5, BLAND = 6;
export type Rygg = 'rod' | 'gul';
export type Sida = 'rygg' | 'framsida';
export type Punkt = [number, number];

/** The share of the card's width and length that the back's coloured field takes (the rest is the margin), as the editor draws it. */
export const FALT: Record<Rygg, {bredd: number; langd: number}> = {rod: {bredd: 220 / 252, langd: 320 / 352}, gul: {bredd: 212 / 252, langd: 312 / 352}};

/**
 * What a pixel is in a film in key colours. The red back is a strong, pure red: its redness (how far red stands over
 * the larger of green and blue, as a share of red) at least 0.5 and its tone not toward orange. The doll's card has
 * 0.65; skin (about 0.25), a dusty pink blouse (0.38) and the dark red of a chair (red under 110) are not it, and
 * neither is a card that has gone pale or dark or is smeared into the green by its speed. BLAND is the red back
 * mixed with skin: redder than skin and more orange than the card. Fingers in front of a card are skin and a card is
 * red; a patch of the mix is skin showing through the card, or a card smeared across a hand by its speed.
 */
export function klass(r: number, g: number, b: number, rygg: Rygg = 'rod'): number {
  const hog = Math.max(r, g, b), lag = Math.min(r, g, b);
  if (g > r + 40 && g > b + 40) return GRON;
  if (lag > 175 && hog - lag < 45) return VIT;
  if (g > 140 && b > 150 && g - r > 70 && b - r > 70) return RAM;
  if (r > 150 && b > 140 && g < Math.min(r, b) - 45) return MARKE;
  if (rygg === 'gul') return r > 170 && g > 140 && b < 0.45 * g && r - g < 90 ? RYGG : ANNAT;
  const rodhet = (r - Math.max(g, b)) / (r || 1), ton = (g - b) / (r || 1);
  if (r >= 110 && rodhet >= 0.5 && ton <= 0.06 && ton >= -0.2) return RYGG;
  if (r >= 150 && ton <= 0.13 && ((rodhet >= 0.37 && rodhet < 0.5 && ton >= 0.03) || (rodhet >= 0.5 && ton > 0.06))) return BLAND;
  return ANNAT;
}
/** Whether a pixel of this class belongs to the side of the card that is shown. */
export const kortfarg = (k: number, sida: Sida) => sida === 'rygg' ? k === RYGG : k === VIT || k === RAM || k === MARKE;

/** The convex outline of a set of points, counter-clockwise in a frame with y up (clockwise on screen). */
export function skal(punkter: Punkt[]): Punkt[] {
  const p = [...punkter].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const kors = (o: Punkt, a: Punkt, b: Punkt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const halva = (rad: Punkt[]) => { const h: Punkt[] = []; for (const q of rad) { while (h.length >= 2 && kors(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...halva(p), ...halva(p.reverse())];
}
/** The area inside an outline. */
export function yta(o: Punkt[]): number {
  let s = 0;
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; s += a[0] * b[1] - a[1] * b[0]; }
  return Math.abs(s) / 2;
}
/** The smallest rectangle around a convex outline: its long side, its short side and the long side's direction in degrees (0 along x, 90 along y). */
export function minstaRektangel(o: Punkt[]): {langd: number; bredd: number; vinkel: number} {
  let basta = {langd: 0, bredd: 0, vinkel: 0}, minst = Infinity;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-9) continue;
    const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const q of o) { const u = q[0] * ux + q[1] * uy, v = -q[0] * uy + q[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const du = u1 - u0, dv = v1 - v0;
    if (du * dv < minst) { minst = du * dv; const grader = Math.atan2(uy, ux) * 180 / Math.PI + (du >= dv ? 0 : 90); basta = {langd: Math.max(du, dv), bredd: Math.min(du, dv), vinkel: ((grader % 180) + 180) % 180}; }
  }
  return basta;
}
/** Whether a point lies inside a convex outline grown outward by `marginal`. */
export function inuti(o: Punkt[], x: number, y: number, marginal = 0): boolean {
  let s = 0;
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; s += a[0] * b[1] - a[1] * b[0]; }
  const varv = s >= 0 ? 1 : -1;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (varv * ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / l < -marginal) return false;
  }
  return true;
}

/** The card's coloured field as pixels show it. `fyllnad` is the share of the outline that has the card's colour: 1 for a whole field, lower where a finger, a patch of another colour or the felt takes part of it. */
export type Kortmatt = {yta: number; langd: number; bredd: number; vinkel: number; fyllnad: number; mitt: Punkt; skal: Punkt[]; farg?: number[]};
// (`farg`: the median colour of the field's pixels, where the one who measured has the picture)
/** The film's card: its field, and `blandat`, the pixels where the red back is mixed with skin (patches only, not the thin line along an edge). */
export type Filmkort = Kortmatt & {blandat: number};

/** The measures of the set pixels of a mask (row by row, w wide), or null for fewer than `minst` pixels. A pixel is a unit square, so a filled a × b block measures a by b. */
export function matt(mask: Uint8Array, w: number, h: number, minst = 12): Kortmatt | null {
  const horn: Punkt[] = []; let n = 0, sx = 0, sy = 0;
  for (let y = 0; y < h; y++) {
    let a = -1, b = -1;
    for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (a < 0) a = x; b = x; n++; sx += x + 0.5; sy += y + 0.5; }
    if (a >= 0) horn.push([a, y], [a, y + 1], [b + 1, y], [b + 1, y + 1]);
  }
  if (n < minst) return null;
  const o = skal(horn), r = minstaRektangel(o);
  return {yta: n, ...r, fyllnad: n / yta(o), mitt: [sx / n, sy / n], skal: o};
}

export type Del = {yta: number; lada: [number, number, number, number]; pixlar: number[]};
/** The connected pieces of a mask (pixels that touch by a side or a corner), the largest first. */
export function delar(mask: Uint8Array, w: number, h: number): Del[] {
  const sedd = new Uint8Array(w * h), ut: Del[] = [];
  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || sedd[start]) continue;
    const pixlar = [start], lada: [number, number, number, number] = [w, h, -1, -1]; sedd[start] = 1;
    for (let k = 0; k < pixlar.length; k++) {
      const q = pixlar[k], x = q % w, y = (q - x) / w;
      lada[0] = Math.min(lada[0], x); lada[1] = Math.min(lada[1], y); lada[2] = Math.max(lada[2], x); lada[3] = Math.max(lada[3], y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, nq = ny * w + nx;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && mask[nq] && !sedd[nq]) { sedd[nq] = 1; pixlar.push(nq); }
      }
    }
    ut.push({yta: pixlar.length, lada, pixlar});
  }
  return ut.sort((a, b) => b.yta - a.yta);
}

/**
 * The card among the classes of a window's pixels (0 where a pixel is not to count), as a mask of its own.
 * The back: the piece with the most red and the pieces close to it (a finger across a card cuts its field in two). The
 * mix of red and skin holds pieces together and is counted (`blandat`: the mixed pixels of the card's pieces with only
 * mixed pixels two steps to every side, so that the soft line between a card and a finger is not counted).
 * The front: the turquoise frame is found the same way, and the card is what is white, frame or mark inside the
 * frame's outline. White alone is no card: a cuff, a shirt or the doll's own hand is white too, and outside the frame
 * it does not count.
 * A piece further than `nara` pixels from the largest one's box is another card (`extra`) when it is large enough
 * (`extraYta`: the back's red pixels, or the box of a front's frame); smaller ones are specks and are dropped.
 */
export function kortetIFonstret(kl: Uint8Array, w: number, h: number, sida: Sida, nara: number, extraYta: number): {kort: Uint8Array; blandat: number; extra: {yta: number; mitt: Punkt}[]} {
  const med = new Uint8Array(w * h), kort = new Uint8Array(w * h), extra: {yta: number; mitt: Punkt}[] = [], karna = sida === 'rygg' ? RYGG : RAM;
  for (let q = 0; q < w * h; q++) if (kl[q] === karna || (sida === 'rygg' && kl[q] === BLAND)) med[q] = 1;
  const d = delar(med, w, h).map(del => ({...del, farg: del.pixlar.reduce((n, q) => n + (kl[q] === karna ? 1 : 0), 0)})).filter(x => x.farg >= 6).sort((a, b) => b.farg - a.farg);
  if (!d.length) return {kort, blandat: 0, extra};
  const [x0, y0, x1, y1] = d[0].lada; let blandat = 0;
  for (const del of d) {
    const [a0, b0, a1, b1] = del.lada, gap = Math.hypot(Math.max(0, a0 - x1, x0 - a1), Math.max(0, b0 - y1, y0 - b1)), stor = sida === 'rygg' ? del.farg : (a1 - a0 + 1) * (b1 - b0 + 1);
    if (del === d[0] || gap <= nara) for (const q of del.pixlar) {
      if (kl[q] === karna) { kort[q] = 1; continue; }
      const x = q % w, y = (q - x) / w; let inne = x > 1 && y > 1 && x < w - 2 && y < h - 2;
      for (let dy = -2; inne && dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (kl[q + dy * w + dx] !== BLAND) inne = false;
      if (inne) blandat++;
    } else if (stor >= extraYta) extra.push({yta: stor, mitt: [(a0 + a1 + 1) / 2, (b0 + b1 + 1) / 2]});
  }
  const ram = sida === 'framsida' ? matt(kort, w, h, 6)?.skal : undefined;
  if (ram) {
    const xs = ram.map(p => p[0]), ys = ram.map(p => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(h, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(w, Math.max(...xs)); x++) if (kortfarg(kl[y * w + x], sida) && inuti(ram, x + 0.5, y + 0.5)) kort[y * w + x] = 1;
  }
  return {kort, blandat, extra};
}

/** Each set pixel spread to its neighbours within `r` pixels (a box), for the mask of what stands still. */
export function vidga(mask: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const rad = new Uint8Array(w * h), ut = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { let kvar = -1; for (let x = -r; x < w; x++) { const fram = x + r; if (fram < w && mask[y * w + fram]) kvar = 2 * r; if (x >= 0 && kvar >= 0) rad[y * w + x] = 1; kvar--; } }
  for (let x = 0; x < w; x++) { let kvar = -1; for (let y = -r; y < h; y++) { const fram = y + r; if (fram < h && rad[fram * w + x]) kvar = 2 * r; if (y >= 0 && kvar >= 0) ut[y * w + x] = 1; kvar--; } }
  return ut;
}

/** The doll's card in one of its frames: the whole field as the motion and the camera give it (`falt`), and the part of it the doll's own film shows (`syns`, null where the hand hides it all). */
export type Dockkort = {falt: {langd: number; bredd: number; yta: number}; syns: Kortmatt | null};
export type Avvikelse = {vad: 'borta' | 'for-langt' | 'for-brett' | 'for-kort' | 'for-smalt' | 'hal' | 'genomlyst' | 'annan-farg' | 'extra-kort'; film: number; docka: number; grans: number; over: number};
/**
 * The limits. A card may not be larger than the doll's whole field by more than `storre` (the reviewer's rule is the
 * same size within 10 %; the rest is what the edge's blur and the fit of the outline take), and not smaller than the
 * part the doll shows by more than `mindre` (looser: the film's fingers never cover exactly what the doll's do).
 * `fyllnad`: how much lower the share of the outline in the card's colour may be than the doll's. `genomlyst`: the
 * largest patch of red mixed with skin, as a share of the field. `farg`: how far the median colour of the film's card
 * may lie from the doll's (the distance in red, green and blue, 0 to 255 each; a card in the right colour lies 10 to
 * 40 away, one gone dark wine red about 100). `borta`: the share of the card the doll shows under which the film's
 * card counts as not seen in its colour. `extra`: the share of a field from which a loose piece is a second card.
 * `slutare`: the share of the film's own card movement in one frame that is allowed on the sizes, both ways: a moving
 * card is smeared along its way, longer where the smear keeps its colour and shorter where it blends into the felt.
 */
export const GRANSER = {borta: 0.4, storre: 0.15, mindre: 0.3, fyllnad: 0.15, genomlyst: 0.05, farg: 60, slutare: 0.5, extra: 0.25};

/**
 * What differs between the film's card (`film`, null when no pixels in the card's colour were found) and the doll's in
 * the same moment, the worst first. `fart` is how far the film's card moves in one frame. An empty list is no warning;
 * a warning is a place to look, not a verdict.
 */
export function jamfor(docka: Dockkort, film: Filmkort | null, fart = 0, extra: {yta: number}[] = [], g = GRANSER): Avvikelse[] {
  const ut: Avvikelse[] = [], sudd = fart * g.slutare, syns = docka.syns;
  const over = (vad: Avvikelse['vad'], f: number, d: number, grans: number, hogst: boolean) => { if (hogst ? f > grans : f < grans) ut.push({vad, film: f, docka: d, grans, over: Math.abs(f - grans) / Math.max(d, 1e-9)}); };
  for (const e of extra) if (e.yta >= g.extra * docka.falt.yta) ut.push({vad: 'extra-kort', film: e.yta, docka: 0, grans: g.extra * docka.falt.yta, over: e.yta / docka.falt.yta});
  if (syns && (!film || film.yta < g.borta * syns.yta)) ut.push({vad: 'borta', film: film?.yta ?? 0, docka: syns.yta, grans: g.borta * syns.yta, over: 1});
  else if (film) {
    over('for-langt', film.langd, docka.falt.langd, docka.falt.langd * (1 + g.storre) + sudd, true);
    over('for-brett', film.bredd, docka.falt.bredd, docka.falt.bredd * (1 + g.storre) + sudd, true);
    if (syns) {
      over('for-kort', film.langd, syns.langd, syns.langd * (1 - g.mindre) - sudd, false);
      over('for-smalt', film.bredd, syns.bredd, syns.bredd * (1 - g.mindre) - sudd, false);
      over('hal', film.fyllnad, syns.fyllnad, syns.fyllnad - g.fyllnad, false);
    }
    if (film.blandat > g.genomlyst * docka.falt.yta) ut.push({vad: 'genomlyst', film: film.blandat, docka: 0, grans: g.genomlyst * docka.falt.yta, over: film.blandat / docka.falt.yta});
    const avst = syns?.farg && film.farg ? Math.hypot(...film.farg.map((x, k) => x - syns.farg![k])) : 0;
    if (avst > g.farg) ut.push({vad: 'annan-farg', film: avst, docka: 0, grans: g.farg, over: avst / 255});
  }
  return ut.sort((a, b) => b.over - a.over);
}
