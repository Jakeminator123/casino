// Every key of the 3D scene's state (SceneState in scenen/scen.ts) as data: the group it is shown in, a short Swedish
// label, what kind of control it is (switch, slider with range, step and unit, choice with Swedish names, a set of marks,
// text), one line of help, and whom it is for (D: the look itself; U: the developer's calibration). Ranges and steps are the
// 3D page's own (scenen/sida.ts). The preset store (scenen/spara-utseende.ts) checks a saved look against it, and the
// view Scenen writes a look into the 3D page's address with it. Beside them, the page's own words in its address that are
// no part of a look: the dealer and the sequence it plays (PAGE_WORDS, readDealer). Pure: no DOM, no network, no three.
import type { SceneState } from "./scen.ts";

export type SceneKey = keyof SceneState;
export type GroupId = "bild" | "miljo" | "rorelser" | "ljus" | "bord" | "kamera" | "avancerat";
export type Who = "D" | "U";
export type Option = { value: string; label: string };

/** The groups in their order. Bild comes first: the picture's format and its framing. Avancerat is the calibration and starts folded away. */
export const GROUPS: readonly { id: GroupId; label: string; folded: boolean }[] = [
  { id: "bild", label: "Bild", folded: false },
  { id: "miljo", label: "Miljö", folded: false },
  { id: "rorelser", label: "Rörelser", folded: true },
  { id: "ljus", label: "Ljus", folded: true },
  { id: "bord", label: "Bord", folded: true },
  { id: "kamera", label: "Kamera", folded: true },
  { id: "avancerat", label: "Avancerat", folded: true },
];

export type Control =
  | { kind: "switch" }
  | { kind: "slider"; min: number; max: number; step: number; unit: string }
  /** open: values beyond the options are allowed (the rooms of the register, named at run time). */
  | { kind: "choice"; options: readonly Option[]; open?: boolean }
  /** Several of a list held in one word: "all", "none" or a comma list (the felt's marks). */
  | { kind: "set"; options: readonly Option[] }
  | { kind: "text"; maxLength: number };

/**
 * needs: the key only does something while another key holds one of these values (the flicker's timing while the light
 * flickers, the felt's colour under the code's own felt). A panel can tuck it under that key and hide it while it does nothing.
 */
export type Needs = { key: SceneKey; is: readonly (string | boolean)[] };
export type KeySpec = { key: SceneKey; group: GroupId; label: string; help: string; who: Who; needs?: Needs } & Control;

const opts = (...pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));
const slider = (min: number, max: number, step: number, unit = ""): Control => ({ kind: "slider", min, max, step, unit });
const choice = (...pairs: [string, string][]): Control => ({ kind: "choice", options: opts(...pairs) });
const toggle: Control = { kind: "switch" };

/** The built rooms; the register's 360° rooms (scenen/rum.json) are added by the page at run time. */
export const BUILT_ROOMS: readonly Option[] = opts(["salong", "3D-salong"], ["hall", "Spelhall"]);
/** The blur that suits a built room (scenen/sida.ts blurOf); a 360° room's is in its register entry. */
export const BUILT_BLUR: Readonly<Record<string, number>> = { salong: 11, hall: 11 };
/** A room id as the register allows it (scenen/rum.ts readRegister). */
export const ROOM_ID = /^[a-z0-9-]{1,30}$/;
/** How far a room's horizon may be raised or lowered, degrees: the register's own (scenen/rum.ts readRegister) and the key horizon over it, each. */
export const HORIZON_LIMIT = 20;

/** The felt's marks (FELT_MARKS in scenen/bord.ts, which brings three and so cannot be built in here). */
export const MARKS: readonly Option[] = opts(
  ["trim", "Dealerkantens list"],
  ["arc", "Bågen"],
  ["text", "BLACKJACK PAYS 3 TO 2"],
  ["logo", "Loggan"],
  ["rings", "Insatsringar"],
  ["numbers", "Platsnummer"],
);
/**
 * Marks a look could carry and no longer has: the card places' frames (boxes, "Kortrutor"), gone 2026-11-30, since the live
 * table has none and they never show in the scene (domen/DOMAR.md). A saved look or an address that names one is read
 * without it and without a word, as a retired key is (scenen/utseenden.ts validateState, scenen/bord.ts feltMarks).
 */
export const RETIRED_MARKS: readonly string[] = ["boxes"];

// What each key needs to do anything, read off the scene (scenen/scen.ts, rum.ts, bord.ts): the
// shimmer's length only with the shimmer, the depth ramp only with depth blur, the room's light on the table only on the
// photo surface, the felt colour only under the code's own felt, the focus distance only with the own focus and the depth
// of field only with a focus at all.
const NEEDS: Partial<Record<SceneKey, Needs>> = {
  roomShiftSeconds: { key: "roomShift", is: ["shimmer"] },
  dofRange: { key: "depthBlur", is: [true] },
  flickerEvery: { key: "flicker", is: [true] },
  flickerStrength: { key: "flicker", is: [true] },
  fanStrength: { key: "fan", is: [true] },
  fanPeriod: { key: "fan", is: [true] },
  roomLight: { key: "surface", is: ["photo", "natur", "natur-2", "natur-3", "natur-duk", "skannat", "skannat-2"] },
  felt: { key: "cloth", is: ["print"] },
  focusDistance: { key: "focus", is: ["manual"] },
  tolerance: { key: "focus", is: ["dealer", "manual"] },
};

const spec = (key: SceneKey, group: GroupId, who: Who, label: string, control: Control, help: string): KeySpec => ({ key, group, who, label, help, ...(NEEDS[key] ? { needs: NEEDS[key] } : {}), ...control });

export const SCENE_KEYS: readonly KeySpec[] = [
  // ── Miljö ──
  spec("room", "miljo", "D", "Rum", { kind: "choice", options: BUILT_ROOMS, open: true }, "Rummet bakom dealern: byggt eller en 360°-bild. Oskärpan och höjden följer med rummet."),
  spec("horizon", "miljo", "D", "Bakgrundens höjd", slider(-HORIZON_LIMIT, HORIZON_LIMIT, 0.5, "°"), "Rummets horisont höjd eller sänkt från rummets egen, som ligger i kamerans ögonhöjd: högre visar mer golv, lägre mer tak. 0 är rummets eget."),
  spec("roomShift", "miljo", "D", "Byte av rum", choice(["cut", "Klipp"], ["shimmer", "Skimmer"]), "Ett klipp, eller ett skimmer av guldpaljetter som rummet byts under."),
  spec("roomShiftSeconds", "miljo", "D", "Skimrets längd", slider(1, 5, 0.1, " s"), "Hur länge skimret varar; gäller nästa byte."),
  spec("blur", "miljo", "U", "Oskärpa bakom", slider(0, 30, 0.5, " px"), "Hur oskarpt rummet är längst bort; med skärpa på styrkan för all oskärpa."),
  spec("depthBlur", "miljo", "U", "Djuposkärpa", toggle, "Oskärpan växer med avståndet bakom dealern (rum med djup, som 3D-salongen)."),
  spec("dofRange", "miljo", "U", "Full oskärpa efter", slider(0.5, 12, 0.1, " m"), "Hur långt bakom bordskanten rummet blir som oskarpast."),
  // ── Rörelser ──
  spec("clock", "rorelser", "D", "Klocka", toggle, "En stående klocka i rummet som visar rätt tid."),
  spec("dust", "rorelser", "D", "Damm i luften", slider(0, 1, 0.01), "Damm, i skogen pollen och löv, bakom och framför dealern. 0 är av."),
  spec("flicker", "rorelser", "D", "Ljusskifte", toggle, "Ljuset skiftar till ibland: ett neonrör som flimrar, eller ett moln för solen."),
  spec("flickerEvery", "rorelser", "U", "Ungefär var", slider(4, 90, 1, " s"), "Hur ofta ljuset skiftar."),
  spec("flickerStrength", "rorelser", "U", "Skiftets djup", slider(0, 1, 0.01), "Hur mycket ljuset dämpas när det skiftar."),
  spec("fan", "rorelser", "D", "Fläktskugga", toggle, "En långsam takfläkt under en lampa kastar svag skugga över dealer och bord."),
  spec("fanStrength", "rorelser", "U", "Fläktens styrka", slider(0, 0.4, 0.01), "Hur mörk fläktens skugga är; håll den svag."),
  spec("fanPeriod", "rorelser", "U", "Sekunder per blad", slider(2, 12, 0.5, " s"), "Fläktens fart: sekunder mellan två blad."),
  spec("roomLife", "rorelser", "U", "Rörelse i rummet", toggle, "Folk som står stilla i ett 360°-rum rör sig: en film över dem i bilden (Venedig, Monaco, Spelhålan)."),
  spec("smoke", "rorelser", "U", "Rök över bordet", slider(0, 1, 0.05), "En låg rök som ligger över filten och driver långsamt, tätast runt bordets kant. 0 är av (prov)."),
  // ── Ljus ──
  spec("baseLight", "ljus", "D", "Grundljus", toggle, "Bordet, skon och lådan lyses av dockstudions lampor, samma som ljuset på dealern i filmen. Av: scenens eget varma ljus från bildens vänster."),
  spec("exposure", "ljus", "U", "Ljus i rummet", slider(0.3, 2, 0.05), "Rummets ljusstyrka bakom dealern; 1 är som förut."),
  spec("roomLight", "ljus", "U", "Rumsljus på bordet", slider(0, 2.5, 0.05), "Hur starkt rummet lyser upp och speglas i bordet (gäller ytan Fotomaterial)."),
  spec("lamp", "ljus", "U", "Lampa över dealern", slider(0, 1, 0.05), "Del av bordets ljus från en lampa ovanför dealern; faller av mot spelarna. 0 är av."),
  spec("wrap", "ljus", "U", "Ljus runt dealern", slider(0, 1.5, 0.05), "Rummet bakom dealern som ett svagt ljus längs konturen, så att dealern står i rummet. 0 är av."),
  spec("dealerRoom", "ljus", "U", "Rumsljus på dealern", slider(0, 1, 0.05), "Dealern tar rummets färg och nivå, så att ett mörkt rum tonar ned honom, och mer ljus på den sida rummets ljus kommer ifrån; i alla rum. 1 (förval) är hela, 0 är av."),
  spec("roomFromDealer", "ljus", "U", "Rummet efter dealern", slider(0, 1, 0.05), "Rummet tar ljuset på dealern i filmerna: rummets nivå och färgton, bordets lampor, och ljusare åt den sida dealern är ljusast. 0 är av; utan vald dealer, eller med en vars ljus inte är mätt, ändras inget."),
  spec("filmBright", "ljus", "U", "Dealerns ljusstyrka", slider(0.6, 1.4, 0.01), "Filmens nivå; 1 är filmen som den är."),
  spec("filmWarm", "ljus", "U", "Dealerns värme", slider(-0.2, 0.2, 0.005), "Filmens färgton, kallare eller varmare; 0 är filmen som den är."),
  // ── Bord ──
  spec("cloth", "bord", "U", "Duk", choice(["print", "Kodens filt"], ["runway", "Runway-filten"], ["runway-2", "Runway-filten 2: tät duk"], ["runway-3", "Runway-filten 3: borstad boj"]), "Kodens filt är den ritade filten; Runway-filtarna tar färg och lugg ur var sin Runway-bild av hemvyn."),
  spec("felt", "bord", "U", "Filtens färg", choice(["green", "Grön"], ["blue", "Blå"], ["vin", "Vinröd"], ["svart", "Svart"]), "Filtens färg; gäller Kodens filt."),
  spec("marks", "bord", "U", "Markeringar", { kind: "set", options: MARKS }, "Vad filten bär för tryck, varje slag för sig."),
  spec("logo", "bord", "U", "Logotext", { kind: "text", maxLength: 28 }, "Texten på filten."),
  spec("surface", "bord", "U", "Yta", choice(["painted", "Målad"], ["photo", "Fotomaterial"], ["natur", "Naturmaterial"], ["natur-2", "Naturmaterial 2: blankt läder"], ["natur-3", "Naturmaterial 3: slätt läder"], ["natur-duk", "Duken på naturbordet"], ["skannat", "Skannat material"], ["skannat-2", "Skannat material 2: ullfilt, narvläder med söm, lackat trä"]), "Fotomaterial tar rummets ljus; Naturmaterial ger Runway-läder; Duken: filten i eget ljus, reling och metall i rummets; Skannat material: filt, läder, trä och borstad mässing ur fria bibliotek, i rummets ljus; Skannat material 2: en tät ullfilt, kastanjebrunt narvläder med söm, lackat körsbärsträ och borstad mässing."),
  spec("base", "bord", "U", "Underrede", choice(["column", "Pelare"], ["legs", "Två ben"]), "Bordets fot; syns när kameran backar."),
  spec("tableSize", "bord", "U", "Bordets storlek", slider(0.9, 1.4, 0.05, " ×"), "Filt, reling och fot växer åt sidorna och mot spelarna; dealerns kant och trycket står kvar. 1 är som förut (prov)."),
  spec("cups", "bord", "U", "Mugghållare", toggle, "Hållare i guld, försänkta i relingens läder mellan platserna. Förval på."),
  spec("shoe", "bord", "D", "Sko och låda", choice(["verklig", "Verklig"], ["docka", "Dockans"]), "Verklig: tjock klar akryl som bryter ljuset, en kortlek med skärkort, läppen där kortet dras ut och en bunt använda kort i lådan. Dockans: samma sko och låda som i Dockan. Mått och plats är desamma."),
  // ── Kamera ──
  spec("mode", "kamera", "U", "Kameraläge", choice(["look", "Titta runt"], ["lean", "Luta, flytta"]), "Titta runt vrider på stället, exakt för filmen. Luta flyttar kameran: rum och bord i 3D."),
  spec("sway", "kamera", "U", "Gunga kameran", toggle, "Kameran gungar långsamt av sig själv."),
  spec("focus", "kamera", "U", "Skärpa", choice(["off", "Av"], ["dealer", "Dealern"], ["manual", "Eget"]), "Dealern: skärpan ligger vid bordskanten där dealern sitter. Eget: på ett avstånd du väljer."),
  spec("focusDistance", "kamera", "U", "Eget avstånd", slider(0.3, 12, 0.01, " m"), "Skärpeplanets avstånd när skärpan är Eget."),
  spec("tolerance", "kamera", "U", "Skärpedjup", slider(0, 0.8, 0.01), "Hur mycket runt skärpeplanet som är skarpt."),
  // ── Bild: the picture's format and framing; kept here in the list so that an address keeps its order ──
  // The format is the page's own and never saved with a look (scenen/utseenden.ts savedState).
  spec("format", "bild", "D", "Format", choice(["desk", "Dator 1728×972"], ["mob", "Mobil 9:16"], ["fill", "Fyll fönstret"]), "Bildens format: filmens egen ruta, en mobil på höjden eller hela fönstret."),
  spec("zoom", "bild", "D", "Zoom", slider(0.45, 2.5, 0.01, "×"), "Hur nära bilden går; 1 är filmens egen ruta. Mushjulet zoomar bara med Ctrl eller ⌘ nedtryckt."),
  spec("pitch", "bild", "D", "Vrid höjdled", slider(-35, 25, 0.5, "°"), "Bilden vriden upp eller ned från filmens egen."),
  spec("yaw", "bild", "U", "Vrid sidled", slider(-60, 60, 0.5, "°"), "Bilden vriden åt sidan. Dra i bilden gör detsamma."),
  spec("dx", "kamera", "U", "Flytta sidled", slider(-0.9, 0.9, 0.005, " m"), "Kameran flyttad åt sidan; filmen börjar ljuga ju längre."),
  spec("dy", "kamera", "U", "Flytta höjd", slider(-0.3, 0.5, 0.005, " m"), "Kameran flyttad upp eller ned."),
  spec("dz", "kamera", "U", "Flytta djup", slider(-0.5, 1.6, 0.005, " m"), "Kameran flyttad bakåt eller framåt."),
  spec("aim", "kamera", "U", "Sikta på dealern", toggle, "Kameran håller blicken på dealern när den flyttas."),
  // ── Avancerat: kalibrering ──
  spec("panoramaTurn", "avancerat", "U", "Panoramats vridning", slider(0, 360, 1, "°"), "Hur 360°-bilden är vriden; 90 lägger bildens mitt bakom dealern."),
  spec("shadow", "avancerat", "U", "Skuggor på filten", slider(0, 1.6, 0.05), "Hur mycket av filmens skugga på filten som behålls; 1 är filmen som den är."),
  spec("guides", "avancerat", "U", "Hjälplinjer", toggle, "Filmrutan, bordskanten och filmens bordsyta som linjer."),
];

/** Whether a key does anything in this state (its needs are met). */
export const inUse = (s: KeySpec, state: Record<string, unknown>) => !s.needs || s.needs.is.includes(state[s.needs.key] as string | boolean);

const BY_KEY = new Map<string, KeySpec>(SCENE_KEYS.map((s) => [s.key, s]));
/** The control of a key, or null for a word that is not a key of the scene. */
export const keySpec = (key: string): KeySpec | null => BY_KEY.get(key) ?? null;
export const isSceneKey = (key: string): key is SceneKey => BY_KEY.has(key);
/**
 * Keys a look could carry and no longer has: scale ("Skala k") and lens ("Dealerns lins") gave a look a scale and a camera of
 * its own (until 2026-11-26); tray, tableModel, modelCloth, modelWood and modelRail were the former standard's built tray and
 * its table BORD-02 (until 2026-11-27: the live table has neither); chipGloss and tal went with the game (2026-11-28). The
 * rest went when the scene was cut free from the older dealer (2026-11-29): the drawn cards over the film's own card (lins,
 * cards, cardInHand, cardMethod, cardHand, cardScale, cardTaper, cardRank, cardSuit), the key of the green-screen film
 * (keyLo, keyHi, edgeClean, shadowAbove, fold), what was laid on the older dealer's films (filmEven, filmTempo, dealerLife)
 * and the shelf for one of them (shelf). A saved look or an address that still names one is read without it and without a
 * word about it (lib/scene-presets.ts).
 */
export const RETIRED_KEYS: readonly string[] = ["scale", "lens", "tray", "tableModel", "modelCloth", "modelWood", "modelRail", "chipGloss", "tal",
  "lins", "cards", "cardInHand", "cardMethod", "cardHand", "cardScale", "cardTaper", "cardRank", "cardSuit", "keyLo", "keyHi", "edgeClean", "shadowAbove", "fold", "filmEven", "filmTempo", "dealerLife", "shelf"];
/**
 * Choices a key could hold and no longer has, each with the choice that stands in its place: the rooms kuliss and plat and the
 * cloth v6 showed the older dealer's own plates, and the focus follow and card followed the film's card, which without a card
 * track was the focus on the dealer. A saved look that still names one is read with the other, without a word (the 3D page
 * does the same with its address, scenen/scen.ts apply).
 */
export const RETIRED_VALUES: Readonly<Record<string, Readonly<Record<string, string>>>> = { room: { kuliss: "salong", plat: "salong" }, cloth: { v6: "print" }, focus: { follow: "dealer", card: "dealer" } };

// ── The felt's marks in one word (feltMarks / marksText of scenen/bord.ts, same rules) ──
export function marksOf(text: string | null | undefined): Set<string> {
  const word = (text ?? "all").trim().toLowerCase();
  if (word === "all") return new Set(MARKS.map((m) => m.value));
  return new Set(word.split(/[\s,+]+/).filter((w) => MARKS.some((m) => m.value === w)));
}
export function marksText(marks: Iterable<string>): string {
  const on = new Set(marks);
  if (MARKS.every((m) => on.has(m.value))) return "all";
  return MARKS.filter((m) => on.has(m.value)).map((m) => m.value).join(",") || "none";
}
/**
 * A marks word without the retired marks (RETIRED_MARKS), written as marksText writes it: "boxes,rings" is "rings", "boxes"
 * alone "none" and every mark with the frames "all". A word without one stays as it is, and so does one that also names a
 * mark the scene never had, so that the check still refuses it.
 */
export function withoutRetiredMarks(text: string): string {
  const words = text.trim().toLowerCase().split(/[\s,+]+/).filter(Boolean);
  if (!words.some((w) => RETIRED_MARKS.includes(w))) return text;
  const rest = words.filter((w) => !RETIRED_MARKS.includes(w));
  return rest.every((w) => MARKS.some((m) => m.value === w)) ? marksText(rest) : rest.join(",");
}
/**
 * A value as a saved look or an address may still hold it, read as the scene reads it now: a choice that has gone
 * (RETIRED_VALUES) as the one that stands in its place, a set of marks without the marks that have gone (withoutRetiredMarks).
 */
export function currentValue(s: KeySpec, value: unknown): unknown {
  if (typeof value !== "string") return value;
  if (Object.hasOwn(RETIRED_VALUES, s.key) && Object.hasOwn(RETIRED_VALUES[s.key], value)) return RETIRED_VALUES[s.key][value];
  return s.kind === "set" ? withoutRetiredMarks(value) : value;
}

/**
 * The look the 3D page's address gives (scenen/sida.ts; lookQuery in utseenden.ts writes it): every key of the scene's state
 * that it names, read as its kind (a number, a switch 1/0, a word), as the scene reads it now (currentValue) and checked
 * against its control (checkValue), so that a value that does not fit its key (zoom=abc, dz=9) is left out and named in
 * `errors` instead of drawing a broken picture. Words that are no key of the state (the page's own ui and robot, a key that
 * has gone) are not the look's and are passed over; a room is not held against the register here (the scene shows the salon
 * for one it lacks, scen.ts apply).
 */
export function readQuery(query: Iterable<[string, string]>, defaults: SceneState): { state: Partial<SceneState>; errors: string[] } {
  const state: Record<string, unknown> = {}, errors: string[] = [];
  for (const [key, text] of query) {
    const s = Object.hasOwn(defaults, key) ? keySpec(key) : null;
    if (!s) continue;
    const base = defaults[s.key], value = currentValue(s, typeof base === "number" ? Number(text) : typeof base === "boolean" ? text === "1" : text);
    const wrong = checkValue(s, value);
    if (wrong) errors.push(`${key} ${wrong}`);
    else state[key] = value;
  }
  return { state: state as Partial<SceneState>, errors };
}

// ── The page's own words in its address, beside the look ──
/**
 * Words of the 3D page's address that are no keys of the look: never saved with a look, never written by the studio's Scenen
 * (lookQuery), and passed over by readQuery. The dealer at the table and the sequence it plays (scenen/sida.ts, group
 * Dealer; studion/server/klipp-routes.ts lists what there is):
 *   dealer   whose cut-out clips: a folder under filmen/klipp/, a person (viktor-berg) or a doll (grund, viktor)
 *   sekvens  which of that dealer's sequences: its playlist's name without .spellista.json, from the scene's camera (plats4)
 * /scenen/?dealer=viktor-berg&sekvens=<namn> opens the scene with that dealer playing that sequence. ui=0 is the picture
 * alone, without panel and heads-up line.
 */
export const PAGE_WORDS = {
  dealer: { help: "Dealern vid bordet: en person eller en docka med utskurna klipp.", shape: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  sekvens: { help: "Sekvensen dealern spelar.", shape: /^[a-z0-9][a-z0-9._-]{0,120}$/ },
} as const;
/** The dealer and sequence an address names, each null when it names none or one that cannot be a name (said in errors, as readQuery says a value that does not fit). */
export function readDealer(query: { get(word: string): string | null }): { dealer: string | null; sekvens: string | null; errors: string[] } {
  const errors: string[] = [];
  const word = (name: keyof typeof PAGE_WORDS) => {
    const text = query.get(name);
    if (text === null || text === "") return null;
    if (PAGE_WORDS[name].shape.test(text)) return text;
    errors.push(`${name} ”${text.slice(0, 40)}” är inget namn`);
    return null;
  };
  return { dealer: word("dealer"), sekvens: word("sekvens"), errors };
}

// ── Values ──
type Value = SceneState[SceneKey];
/** Whether text holds a control character (a line break, a bell): never in a label or on the felt. */
export const hasControl = (text: string) => [...text].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127);

/** Whether a value fits its key; a Swedish reason when it does not. rooms: the register's rooms, when known. */
export function checkValue(s: KeySpec, value: unknown, rooms?: readonly string[]): string | null {
  switch (s.kind) {
    case "switch":
      return typeof value === "boolean" ? null : "ska vara sant eller falskt";
    case "slider":
      if (typeof value !== "number" || !Number.isFinite(value)) return "ska vara ett tal";
      return value >= s.min - 1e-9 && value <= s.max + 1e-9 ? null : `ska ligga mellan ${decimal(s.min)} och ${decimal(s.max)}`;
    case "choice":
      if (typeof value !== "string") return "ska vara ett av valen";
      if (s.options.some((o) => o.value === value)) return null;
      if (s.open && ROOM_ID.test(value) && (!rooms || rooms.includes(value))) return null;
      return `känner inte till "${value.slice(0, 40)}"`;
    case "set": {
      if (typeof value !== "string") return "ska vara all, none eller en lista";
      const words = value.trim().toLowerCase();
      if (words === "all" || words === "none") return null;
      const list = words.split(/[\s,+]+/).filter(Boolean);
      const unknown = list.filter((w) => !s.options.some((o) => o.value === w));
      return list.length && !unknown.length ? null : `känner inte till ${unknown.join(", ") || "en tom lista"}`;
    }
    case "text":
      if (typeof value !== "string") return "ska vara text";
      if (value.length > s.maxLength) return `får vara högst ${s.maxLength} tecken`;
      return hasControl(value) ? "får inte ha styrtecken" : null;
  }
}

/** Swedish decimals: 0.25 → "0,25", −8 → "−8". */
export function decimal(value: number, digits?: number): string {
  const text = digits === undefined ? String(Math.round(value * 1000) / 1000) : value.toFixed(digits);
  return text.replace(".", ",").replace(/^-/, "−");
}
const digitsOf = (step: number) => (step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3);

/** The value as the panel writes it: "0,60", "11 px", "Grön", "På", "alla". */
export function formatValue(s: KeySpec, value: unknown, roomName?: (id: string) => string | undefined): string {
  switch (s.kind) {
    case "switch":
      return value ? "På" : "Av";
    case "slider":
      return `${decimal(Number(value), digitsOf(s.step))}${s.unit}`;
    case "choice": {
      const text = String(value);
      return s.options.find((o) => o.value === text)?.label ?? roomName?.(text) ?? text;
    }
    case "set": {
      const on = marksOf(String(value));
      return on.size === s.options.length ? "alla" : on.size === 0 ? "inga" : `${on.size} av ${s.options.length}`;
    }
    case "text":
      return String(value);
  }
}

/** Two values of a key the same? Numbers within a millionth (a slider and the scene's own arithmetic). */
export function sameValue(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= 1e-6;
  return a === b;
}

/** A value for an address: numbers to at most four decimals, switches 1/0 (as index.html reads them), the rest as is. */
export function encodeValue(s: KeySpec, value: unknown): string {
  if (s.kind === "switch") return value ? "1" : "0";
  if (s.kind === "slider") return String(Math.round(Number(value) * 10000) / 10000);
  return String(value);
}
/** A value from an address, or null when it does not fit the key. */
export function decodeValue(s: KeySpec, text: string, rooms?: readonly string[]): Value | null {
  let value: unknown = text;
  if (s.kind === "switch") value = text === "1" || text === "true" ? true : text === "0" || text === "false" ? false : null;
  else if (s.kind === "slider") value = text.trim() === "" ? NaN : Number(text);
  return value !== null && checkValue(s, value, rooms) === null ? (value as Value) : null;
}

/** The controls whose label, help or group name holds every word of the query (case and accents aside). */
export function searchKeys(query: string, list: readonly KeySpec[] = SCENE_KEYS): KeySpec[] {
  const fold = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [...list];
  return list.filter((s) => {
    const group = GROUPS.find((g) => g.id === s.group)?.label ?? "";
    const options = s.kind === "choice" || s.kind === "set" ? s.options.map((o) => o.label).join(" ") : "";
    const hay = fold(`${s.label} ${s.help} ${group} ${s.key} ${options}`);
    return words.every((w) => hay.includes(w));
  });
}
