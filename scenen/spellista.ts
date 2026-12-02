// A sequence of cut-out clips as the scene plays it: the playlist beside its clips (filmen/klipp/<vem>/<kamera>/<namn>.spellista.json,
// written by the after-work, filmen/efterarbete/lagg-pa-bord.ts --utskuren), read tolerantly, and what each clip shows in
// plain Swedish with its notation ("Kort 1 till plats 4 · GIV A2M>A3P4C1"). Pure: no DOM, no disk, no three, so the
// server's list of dealers (studion/server/klipp-routes.ts) reads a playlist with it and Node tests it
// (studion/tester/klipp.test.ts).
//
// The playlist: {"person", "namn", "kamera", "efterarbete", "fps", "bild": [w, h], "delar": [{"fil", "skrivs", "fran", "till",
// "rutor", "rad"}]}. Only delar[].fil is required. A fil is a plain file name in the playlist's own folder (FIL): nothing with
// a slash, a leading dot or another ending is followed, so a playlist never leads out of its folder. What is missing or wrong
// is said in `fel`, in words for the scene's heads-up line, and a part without a usable fil is left out. `efterarbete` says
// the variant: the scene plays only "utskuren" (UTSKUREN: cut out, with alpha); plain cuts of the green-screen film lie in
// the same folders under another word, or none, and are no dealer for the scene (studion/server/klipp-routes.ts passes them over).

/** A file name in a folder of cut-out clips: small letters, digits, dot, hyphen and underscore, not first a dot; a clip or a playlist. */
export const KLIPP_NAMN = /^[a-z0-9][a-z0-9._-]*\.(?:spellista\.json|webm|mp4)$/;
/** A clip a playlist may name: one of KLIPP_NAMN that is a film. */
export const FIL = /^[a-z0-9][a-z0-9._-]*\.(?:webm|mp4)$/;
/** The ending of a playlist. */
export const SPELLISTA = '.spellista.json';

/** The variant of a playlist that the scene plays: clips cut out with alpha (filmen/efterarbete/lagg-pa-bord.ts --utskuren). */
export const UTSKUREN = 'utskuren';

export type Del = {fil: string; skrivs: string | null; fran: string | null; till: string | null; rutor: number | null; rad: string | null};
export type Spellista = {person: string | null; namn: string | null; kamera: string | null; efterarbete: string | null; fps: number | null; bild: [number, number] | null; delar: Del[]; fel: string[]};

const text = (v: unknown) => typeof v === 'string' && v.trim() ? v.trim() : null;
const count = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null;
/** A playlist as it lies (its JSON), tolerantly: what can be read is kept, and every gap is a line in fel. */
export function lasSpellista(json: unknown): Spellista {
  const fel: string[] = [], j = json && typeof json === 'object' && !Array.isArray(json) ? json as Record<string, unknown> : null;
  if (!j) return {person: null, namn: null, kamera: null, efterarbete: null, fps: null, bild: null, delar: [], fel: ['spellistan går inte att läsa']};
  const fps = typeof j.fps === 'number' && Number.isFinite(j.fps) && j.fps > 0 && j.fps <= 120 ? j.fps : null;
  if (j.fps !== undefined && fps === null) fel.push('bildtakten är inget tal');
  const bild = Array.isArray(j.bild) && j.bild.length === 2 && count(j.bild[0]) && count(j.bild[1]) ? [j.bild[0], j.bild[1]] as [number, number] : null;
  const delar: Del[] = [];
  if (!Array.isArray(j.delar) || !j.delar.length) fel.push('klippen saknas');
  else j.delar.forEach((d: unknown, i: number) => {
    const p = d && typeof d === 'object' ? d as Record<string, unknown> : {}, fil = text(p.fil);
    if (!fil) { fel.push(`klipp ${i + 1} har ingen fil`); return; }
    if (!FIL.test(fil)) { fel.push(`klipp ${i + 1} pekar utanför sin mapp eller på något som inte är en film`); return; }
    delar.push({fil, skrivs: text(p.skrivs), fran: text(p.fran), till: text(p.till), rutor: count(p.rutor), rad: text(p.rad)});
  });
  return {person: text(j.person), namn: text(j.namn), kamera: text(j.kamera), efterarbete: text(j.efterarbete), fps, bild, delar, fel};
}

// ---- what a clip shows, in words ------------------------------------------------------------------------------------
// The anchors (AGENTS.md Orden, dockan/rorelsekatalog.json ankare): A1 the rest, A1S the rest while the bets go down, A1V the
// wait while the players choose, A2.3 at the shoe, A2M the change of hands, A3PnCm card m at place n, A3DCm the dealer's own
// card m, A4D and A4Pn the cards taken up in the collection.
const PLATS_KORT = /^A3P([1-7])C([1-9])$/, DEALER_KORT = /^A3DC([1-9])$/, UPPTAGNA = /^A4P([1-7])$/;
/** An anchor as the place the hand is at: "skon", "plats 4", or null for one the scene does not know. */
function stalle(a: string): string | null {
  let m;
  if (a === 'A1' || a === 'A1S') return 'vilan';
  if (a === 'A1V') return 'väntan';
  if (a === 'A2.3') return 'skon';
  if (a === 'A2M') return 'handbytet';
  if ((m = PLATS_KORT.exec(a))) return `plats ${m[1]}`;
  if (DEALER_KORT.test(a) || a === 'A4D') return 'dealerns kort';
  if ((m = UPPTAGNA.exec(a))) return `plats ${m[1]}`;
  return null;
}
/** The first and last anchor of a notation (STADIUM [Pn] [ut|in] A>B[>C…]), or nulls. */
function ankarenI(skrivs: string | null): [string | null, string | null] {
  const m = skrivs ? /(\S+(?:>\S+)+)$/.exec(skrivs) : null;
  if (!m) return [null, null];
  const a = m[1].split('>');
  return [a[0], a[a.length - 1]];
}
/** What a clip shows, in plain Swedish: where the card or the hand goes. null when its anchors say nothing the scene knows. */
export function vadKlippetVisar(d: Pick<Del, 'skrivs' | 'fran' | 'till'>): string | null {
  const [f, t] = ankarenI(d.skrivs), fran = d.fran ?? f, till = d.till ?? t;
  if (!till) return null;
  let m;
  if ((m = PLATS_KORT.exec(till))) return `Kort ${m[2]} till plats ${m[1]}`;
  if ((m = DEALER_KORT.exec(till))) return `Kort ${m[1]} till dealern`;
  if ((m = UPPTAGNA.exec(till))) return `Korten tas upp vid plats ${m[1]}`;
  if (till === 'A4D') return 'Dealerns kort tas upp';
  const dit = stalle(till), dar = fran ? stalle(fran) : null;
  if (!dit) return null;
  if (fran === till) return till === 'A1S' ? 'Vilan under insatserna' : till === 'A1V' ? 'Väntan medan spelarna väljer' : till === 'A1' ? 'Vila' : `Vid ${dit}`;
  return dar && dar !== dit ? `Från ${dar} till ${dit}` : `Till ${dit}`;
}
/** The heads-up line's words for a clip: its plain words and its notation, either of them when only one is there. */
export function klippetsRad(d: Pick<Del, 'skrivs' | 'fran' | 'till'>, nummer: number, av: number): string {
  const ord = vadKlippetVisar(d);
  return [ord ?? `Klipp ${nummer} av ${av}`, d.skrivs].filter(Boolean).join(' · ');
}

// ---- the joins --------------------------------------------------------------------------------------------------------
/**
 * The frames to leave out at the start of each clip so that a join shows its anchor once. A clip runs between two anchors and
 * holds both: its first frame is the pose it starts in and its last the pose it ends in (lagret/filmregister.ts: two clips in
 * a row share the join frame). Where a clip starts in the anchor the one before it ends in, its first frame is that same pose
 * once more, and played whole it would stand for two frames: it is left out (1). The first clip is played whole (0); so is one
 * whose anchors are not written, or that starts somewhere else.
 */
export function skarvar(delar: readonly Pick<Del, 'skrivs' | 'fran' | 'till' | 'rutor'>[]): number[] {
  const ankare = delar.map(d => { const [f, t] = ankarenI(d.skrivs); return {fran: d.fran ?? f, till: d.till ?? t}; });
  return delar.map((d, i) => i > 0 && ankare[i].fran && ankare[i].fran === ankare[i - 1].till && (d.rutor === null || d.rutor > 1) ? 1 : 0);
}
