// Spelet's picture (components/spelet/SpelView.tsx): a playing card drawn into the film's picture at four given corners.
// The corners come ready from the server (studion/server/spel-routes.ts): a lying card's from its card place, the dealt
// card's from the clip's own track, frame by frame. Nothing here looks at the film.

/** What the picture is drawn with: the table alone, the card atlas (13 x 5 cells: spades, hearts, diamonds, clubs, and the back first in the last row), and the cards cut from it. */
export type Kortbilder = { platta: HTMLImageElement | null; atlas: HTMLImageElement | null; kort: Map<string, HTMLCanvasElement> };

const RANGER = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], FARGER = ["♠", "♥", "♦", "♣"];
/**
 * A card's own picture: 90 x 126 (a real card's shape, 63 x 88 mm), with its corners rounded as a real card's (3.5 mm). About
 * twice the size a card has in the film's picture: a larger one, shrunk to a quarter as it was drawn, left its thin frame as
 * dots along the card's edge (seen 2026-12-03).
 */
const KW = 90, KH = 126, HORN = 5;

/** The picture of a card (null and null: its back), cut from the atlas once and kept; null until the atlas is read. */
export function kortbild(b: Kortbilder, r: string | null, s: string | null): HTMLCanvasElement | null {
  if (!b.atlas) return null;
  const rang = r ? RANGER.indexOf(r) : -1, farg = s ? FARGER.indexOf(s) : -1, cell = rang >= 0 && farg >= 0 ? farg * 13 + rang : 52, namn = String(cell);
  const har = b.kort.get(namn);
  if (har) return har;
  const c = document.createElement("canvas"); c.width = KW; c.height = KH;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const cw = b.atlas.naturalWidth / 13, ch = b.atlas.naturalHeight / 5;
  // (shrunk in two steps, each by less than half, so that every pixel of the atlas counts)
  const halv = document.createElement("canvas"); halv.width = KW * 2; halv.height = KH * 2;
  const h = halv.getContext("2d");
  if (!h) return null;
  h.imageSmoothingQuality = "high";
  h.drawImage(b.atlas, (cell % 13) * cw, Math.floor(cell / 13) * ch, cw, ch, 0, 0, KW * 2, KH * 2);
  ctx.beginPath(); ctx.roundRect(0, 0, KW, KH, HORN); ctx.clip();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(halv, 0, 0, KW, KH);
  b.kort.set(namn, c);
  return c;
}

/**
 * Draws a card's picture at four corners of the picture: `horn` is x and y of its top left, bottom left, bottom right and top
 * right corner, as shares of the picture's width and height. alfa: how much of it is laid on (the steps of a card in motion
 * are drawn 1, 1/2, 1/3 … so that they weigh the same). A card is small in the picture and almost flat to the camera's eye,
 * so its two halves are each laid on straight (the whole card with the first half's lie, then the second half over it, which
 * leaves no seam between them).
 */
export function ritaKort(ctx: CanvasRenderingContext2D, bild: HTMLCanvasElement, horn: readonly number[], w: number, h: number, alfa: number): void {
  if (horn.length < 8) return;
  const [x0, y0, x1, y1, x2, y2, x3, y3] = horn.map((v, i) => v * (i % 2 ? h : w));
  const halva = (sx: number[], sy: number[], dx: number[], dy: number[], kant: [number, number][]) => {
    const den = sx[0] * (sy[1] - sy[2]) + sx[1] * (sy[2] - sy[0]) + sx[2] * (sy[0] - sy[1]);
    if (!den) return;
    const a = (dx[0] * (sy[1] - sy[2]) + dx[1] * (sy[2] - sy[0]) + dx[2] * (sy[0] - sy[1])) / den, b = (dy[0] * (sy[1] - sy[2]) + dy[1] * (sy[2] - sy[0]) + dy[2] * (sy[0] - sy[1])) / den;
    const c = (dx[0] * (sx[2] - sx[1]) + dx[1] * (sx[0] - sx[2]) + dx[2] * (sx[1] - sx[0])) / den, d = (dy[0] * (sx[2] - sx[1]) + dy[1] * (sx[0] - sx[2]) + dy[2] * (sx[1] - sx[0])) / den;
    ctx.save();
    ctx.beginPath(); kant.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
    ctx.transform(a, b, c, d, dx[0] - a * sx[0] - c * sy[0], dy[0] - b * sx[0] - d * sy[0]);
    ctx.globalAlpha = alfa; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bild, 0, 0);
    ctx.restore();
  };
  // (top left, bottom left, top right: the whole card's outline; then bottom left, bottom right, top right: its own half)
  halva([0, 0, KW], [0, KH, 0], [x0, x1, x3], [y0, y1, y3], [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]);
  if (alfa >= 1) halva([0, KW, KW], [KH, KH, 0], [x1, x2, x3], [y1, y2, y3], [[x1, y1], [x2, y2], [x3, y3]]);
}
