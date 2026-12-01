// The live table: the one standard, Livestandarden (Jakob 2026-11-27: "vi byter standard till att i princip enbart utgå
// från vy/vinkel/riktningar/storlekar och annat som fanns i videon"). A real blackjack table measured on a film by the
// measuring workshop live-bj/ (its live-bj/data/uppsattning.json and scen.json, 2026-11-27), copied in here so that this
// is our set-up: nothing here reads live-bj/ when it runs. The camera, the table, the shoe, the card places and the bet
// marks that the game, the doll, the editor, recording and every order use; the two real dealers of the film, Danilo and
// Frasse, were measured at it, and grunddockan stands at it. The seats: 1 nearest the shoe at the dealer's own left (the
// picture's right), clockwise seen from above to 7 at his right; the dealer's own place is D. The Blender build is dockan/bygge/bygg_bord.py (through dockan/bygge/standard.yaml, written by dockan/bygge/gen_standard.py
// out of this file).
//
// Preliminary: measured on one film through one camera. Every number says how sure it is, in the words of the
// measurement: mätt (measured), skattat (estimated, measured but weakly), slutlett (inferred from other measures, not
// seen), antaget (assumed: ours, until a measurement comes). An assumed number is ours on purpose and is changed here
// when it is measured.
//
// World frame: the lens world of the live camera: metres, x toward the picture's right (the dealer's left), y up with the
// felt at y = 0, z toward the player, the camera straight over the origin looking along -z, pitched down and slightly
// rolled. Pure: imports only standarden/space.ts (the vectors and the real card), no I/O, so the browser reads it too.
import {CARD, cardCorners, type Pixel, type ShoePose, type Vec3} from './space.ts';

const D = Math.PI / 180;
/** How sure a number is (the measurement's own words: measured, estimated, inferred, assumed). */
export type Sure = 'mätt' | 'skattat' | 'slutlett' | 'antaget';

// ---- the camera ------------------------------------------------------------------------------------------------
/**
 * The live table's camera, mätt from 29 single cards lying on the felt (0.54 pixel a corner), checked by the felt's
 * round edge falling on a circle within 1.8 mm. Honest uncertainty: focal length and field of view 5 %, height 2 to 3
 * cm, tilt 0.3 degrees; it stands still through the film. Unlike ours it has its own picture (1728 x 972, 67.6 by 41.3
 * degrees) and a roll: a level line across the felt falls toward the right of the picture by 2.8 pixels per 1000
 * (roll -0.16 degrees). Pixels are pixel centres, origin top left; `centre` is where the optical axis meets the picture.
 */
export type LiveCamera = {focalPx: number; pitch: number; roll: number; height: number; centre: Pixel; film: {width: number; height: number}};
export const LIVE_CAMERA: LiveCamera = {focalPx: 1290.3, pitch: 18.13 * D, roll: -0.16 * D, height: 0.6175, centre: {x: 863.5, y: 485.5}, film: {width: 1728, height: 972}};
/** The camera in the lens world: where it stands, the way it looks, and the picture's right and up (rolled). */
export function liveFrame(c: LiveCamera = LIVE_CAMERA): {position: Vec3; forward: Vec3; right: Vec3; up: Vec3} {
  const s = Math.sin(c.pitch), k = Math.cos(c.pitch), cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  const up0: Vec3 = [0, k, -s]; // the picture's up without roll; right without roll is +x
  return {position: [0, c.height, 0], forward: [0, -s, -k], right: [cr, -up0[1] * sr, -up0[2] * sr], up: [sr, up0[1] * cr, up0[2] * cr]};
}
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A point of the lens world as the live camera draws it, in the live picture's pixels; null behind the camera. */
export function liveSee(p: Vec3, c: LiveCamera = LIVE_CAMERA): Pixel | null {
  const {position, forward, right, up} = liveFrame(c), d: Vec3 = [p[0] - position[0], p[1] - position[1], p[2] - position[2]], z = dot(d, forward);
  return z > 1e-9 ? {x: c.centre.x + c.focalPx * dot(d, right) / z, y: c.centre.y - c.focalPx * dot(d, up) / z} : null;
}
/** The point a pixel of the live picture shows on the level plane `lift` metres over the felt; null at or above the horizon. */
export function liveOnFelt(px: Pixel, lift = 0, c: LiveCamera = LIVE_CAMERA): Vec3 | null {
  const {position, forward, right, up} = liveFrame(c), a = (px.x - c.centre.x) / c.focalPx, b = -(px.y - c.centre.y) / c.focalPx;
  const d: Vec3 = [forward[0] + right[0] * a + up[0] * b, forward[1] + right[1] * a + up[1] * b, forward[2] + right[2] * a + up[2] * b];
  if (d[1] > -1e-9) return null;
  const t = (lift - position[1]) / d[1]; return [position[0] + d[0] * t, position[1] + d[1] * t, position[2] + d[2] * t];
}

// ---- the set-up --------------------------------------------------------------------------------------------------
/** A card place: where a card of that order lies, and how it lies. Measured where the film has enough landings, else from the rule (LIVE.cardRule, layCards). */
export type LiveCard = {
  at: Vec3;
  /** The long side's lie on the felt in degrees, 0 to 180, from the z axis toward the x axis (the measurement's turnM). */
  turn: number;
  /**
   * Where the place and its lie come from, in plain words: `mätt` (the film's landings, both), `mätt, vridningen …` (the
   * place measured, the lie taken from another card where its own landings did not agree on it), `spegel av P<n>.C1` (both
   * from the better measured seat across the table's midline) or `ur regeln: …` (LIVE.cardRule: a step from the card before,
   * and what was in the way where the row folds).
   */
  turnFrom: string;
  /** The film's landings the place stands on; 0 for a place from the rule or from the mirrored seat. */
  landings: number;
  /** The landings' spread, sideways and in depth, in metres. */
  spread: [number, number];
};
/** One of the two measured dealers: where he stands, his hands at rest, and his left hand where it takes the card. */
export type LiveDealer = {
  /** The shoulders' middle, mätt in height and sideways through the camera with the depth antaget (behindEdge). */
  shouldersMiddle: Vec3; shoulderWidth: number; eyesOverFelt: number;
  /** mätt the same way, head level and turned to the camera: chin to crown (skattat: a quarter added over the forehead),
   * and how far the chin and the eyes are over the line between the shoulder joints. Waist and hips are hidden by the table. */
  head: {chinToCrown: number; chinOverShoulders: number; eyesOverShoulders: number};
  /** skattat from the frames where a hand lies still: how far behind the felt's edge the trunk is (give or take 0.1 m). */
  behindEdgeEstimated: number;
  /** skattat and likely too short (what points in depth comes out short); the doll's own arms are used. */
  arm: {upper: number; fore: number};
  /** mätt: the point between the thumb's tip and the index finger's laid on the felt, in the waits (both hands still 1.5 s
   * or more), the four commonest by time, the first this dealer's rest; null where the hand is lifted off the felt. */
  handsAtRest: {left: string; right: string; times: number; seconds: number; leftGrip: Vec3 | null; rightGrip: Vec3 | null}[];
  /** The left hand where it takes the next card: the grip mätt in the picture and laid on the felt (it falls behind the
   * shoe's front there, so the fingertips are lifted), and slutlett where it is: the point on its line of sight nearest
   * the card in the front (atFront), offCard metres from the card's middle. */
  leftAtShoe: {reaches: number; onFelt: Vec3; spread: [number, number]; atFront: Vec3; offCard: number};
};
export type LiveSetup = {
  camera: LiveCamera;
  /** The middle of the dealer's edge, under the camera's line: where the Blender build has its origin, as ours. */
  edge: Vec3;
  /** mätt: a half circle with a straight edge toward the dealer; the circle's centre lies 1.56 cm behind that edge. */
  felt: {centre: Vec3; radius: number; edgeZ: number; frontZ: number; depth: number; widthAtEdge: number};
  /**
   * mätt (live-bj/verktyg/reling.py, live-bj/data/reling.json, 2026-11-27): the padded leather rail round the felt, a low
   * roll standing on the felt's edge, the same round the arc and straight along the dealer's edge. Its section is two half
   * ellipses on a middle width/2 out from the felt's edge at the felt's level: it reaches `width` out, rises `above` over
   * the felt, and its outer side turns in `below` under the felt's level. Measured as a shape: the roll drawn through the
   * camera, its outline against the film's on the empty table along 90 rays round the arc (1.4 pixels rms, at most 3.6).
   * The width is sure to 1 mm (0.065 to 0.066); the height weakly (`above` 0.009 to 0.024, `below` 0.006 to 0.015 fit as
   * well), and the same rail along the dealer's edge falls on the film's there (its top 0.0 pixels off over 31 columns).
   * The Blender build (dockan/bygge/bygg_bord.py) and the scene's 3D table (scenen/bord.ts) draw it so.
   */
  rail: {width: number; above: number; below: number};
  /**
   * mätt (live-bj/verktyg/reling.py, 2026-11-27): a tray behind the dealer's edge at his right (the picture's left), framed
   * by the rail: its right side (the dealer's) is the rail of the arc's end going straight back, its left side's outer
   * edge, toward the table's middle, stands at x = `left`, and its back's outer edge `back` metres behind the dealer's edge
   * (read by eye through the camera, 1 to 2 cm). Its floor is dark like the felt and lies at the felt's level (antaget).
   * In the film a clear box lies in it; ours is empty.
   */
  shelf: {left: number; back: number};
  /**
   * A long clear box (mätt again 2026-11-27 on the film's frames: the deck lies, it does not stand). Its front is a clear
   * frame leaning back from the foot's two front corners, open in a window where the next card's back shows; inside, the
   * deck lies on a bed that rises toward the back, every card leaning back as the front and lying with its long side
   * across the shoe, so that the next card's back is a leaning red face seen from above. The top is open.
   */
  shoe: {
    /** mätt where it stands on the felt (corners read by eye, 1 to 2 cm): by the dealer and toward the players at the front, and the back corner toward the players. */
    foot: {byDealer: Vec3; towardPlayers: Vec3; back: Vec3};
    length: number; width: number;
    /** mätt from the picture: the back's top over the felt; the side walls' top edges run straight from the front's top to it. */
    backHeight: number;
    /** mätt: the front's top over the felt, its two top corners read 0.060 m (by the dealer) and 0.062 m (toward the players). */
    frontHeight: number;
    /** mätt: the front's lean from the felt (radians): its two top corners read 34.0 and 32.8 degrees back from upright, and the next card's back in its window leans the same (53 to 57 degrees from the felt). The cards in the shoe lean as it does. */
    plateLean: number;
    /** mätt: how high over the felt the bed begins at the front, where the next card's lower edge stands (in the front's plane). */
    windowLift: number;
    /** mätt: the bed the deck lies on, its rise from the felt toward the back (radians), seen through the near wall: 13.4 degrees (12 to 13.5 by other readings). */
    bedLean: number;
    /** skattat: how far along the bed the deck reaches from the next card's lower edge. It shrinks as cards are dealt: 0.14 m at 62 s and 0.23 m at 600 s of the film; 0.18 m is eight decks, between them. */
    deckLength: number;
    /** The front's corners, foot by the dealer, foot toward the players, top toward the players, top by the dealer: the feet and the tops mätt, each top straight back and up from its foot. */
    frontCorners: Vec3[];
  };
  /** mätt: a separate clear piece lying flat on the felt just before the shoe's front: its corners and middle. The drawn card slides out over it. */
  clearPiece: {corners: Vec3[]; middle: Vec3};
  /** mätt where it stands: a clear box at the dealer's right, open at the top. Foot, in the dealer's sides (front toward the players): front right, front left, back left. The used cards lie flat in it, back up, in a pile `pile` metres high (skattat: 2 to 5 cm through the film). */
  box: {foot: [Vec3, Vec3, Vec3]; width: number; depth: number; height: number; wall: number; pile: number};
  /** mätt in the 8 keyframes where it lies out (it is not always there): the red cut card before the box. */
  cutCard: {middle: Vec3; size: [number, number]};
  /** mätt: there is none, the chips are the game's graphics. The Blender build can add ours (bygg_bord.py --live --med-bricka), marked as ours. */
  tray: null;
  /** mätt: the middle of the game's seat buttons, the bet marks, seat n at index n − 1: seat 1 nearest the shoe at the dealer's left (the picture's right), to seat 7 at his right. */
  betMarks: Vec3[];
  /**
   * The rule every card place that is not measured follows (layCards), mätt on the film's landings (live-bj/data/givar.json):
   * a player's next card lies `right` metres toward the player's own right and `toDealer` metres toward the dealer, counted
   * in the first card's own lie (the mean of seat 1 to 4: 2.9, 2.8, 3.3, 2.7 cm and 3.7, 3.8, 3.7, 4.1 cm; seat 7 has 3.2 and
   * 3.5 cm the same way round, and its one third card lies 4 mm from the rule). It is the same way round at every seat, not
   * mirrored: the card's index is in its upper left corner, and the next card leaves it showing. The dealer's own cards lie
   * side by side, `dealerSide` apart (the ten clean pairs of his first two cards: Danilo 6.5 cm, Frasse 6.8 cm), the second
   * at his left of the first and the rest at his right (the few landings there are: 6 to 8 cm apart, at his right).
   * `clear` is the felt a place keeps free round it of everything but its own row, and `tight` how close two cards of one
   * row may lie where the row is laid tighter. `armRoom` is how far the straight way from the dealer's right shoulder
   * (liveRightShoulder) to a card keeps from the shoe's foot, so that the arm that lays the card goes past the shoe and not
   * through it (antaget: a forearm's half width and some air; without it grunddockan's forearm went 4 to 5 cm into the shoe's
   * front on the way to two cards laid before the shoe, 1 cm and less from that way). `ringClear` is how far a card keeps
   * from the middle of a bet mark: our bet ring's radius and the felt it keeps clear (standarden/standard.ts BET).
   */
  cardRule: {right: number; toDealer: number; dealerSide: number; clear: number; tight: number; armRoom: number; ringClear: number};
  /**
   * The card places, seven a seat and seven for the dealer: D for the dealer's own and P<seat>.C<order> for a player's (seat
   * 1 nearest the shoe, at the dealer's left). mätt where the film has enough landings that agree, else from the mirrored
   * seat (the first card) or from the rule (cardRule); each says which in `turnFrom`. Laid by layCards below.
   */
  cards: Record<string, LiveCard>;
  dealer: {
    /** The dealer stands when he deals, per Jakob. The source camera cannot see his legs or the floor. */
    sits: false;
    /** antaget: how far behind the felt's edge his trunk is, the plane the heights are measured on. */
    behindEdge: number;
    /** The two real dealers of the film, the källor, by name. */
    styles: {danilo: LiveDealer; frasse: LiveDealer};
  };
  /** slutlett, not mätt (the floor is never in the picture): from the dealers' eyes when they stand at the table. */
  floor: {feltOverFloor: number; giveOrTake: number; seatOverFloor: number};
};

const card = (x: number, z: number, turn: number, turnFrom: string, landings: number, spread: [number, number]): LiveCard => ({at: [x, 0, z], turn, turnFrom, landings, spread});
/**
 * The card places the film measures well enough to stand as they are (live-bj/data/uppsattning.json card_places, the
 * landings one by one in givar.json): the first two cards of seat 1 to 4 and of seat 7, seat 1's third, and the dealer's
 * first. The lie is the landings' own where they agree on it (long_side_agreement 0.5 or more), else the row's first
 * card's. What is not here is laid by the rule (layCards), and why:
 * - Seat 5 has three first cards that lie 3 to 5 cm apart and no second; seat 6 three and two, the second 1 cm in front of
 *   the first. Their first cards are the mirror image of seat 3's and seat 2's (6 and 14 landings): one landing at seat 5
 *   lies 1.3 cm from it, and the four that agree at seat 6 lie 1 to 3 cm from it.
 * - Seat 7's first card is its own (five landings within 1.5 cm, 1 cm from the mirror image of seat 1's; the 10.7 cm of
 *   spread was one card being collected); its lie is the mirror image of seat 1's (the five clean ones read 129.4).
 * - Seat 2's and seat 7's third cards were three landings each, of which one was a third card (the others the second card
 *   seen twice and a neighbour's third): seat 7's lies 5 mm from the rule and seat 2's 3 cm (laid short that round); seat
 *   3's one third card, counted to seat 2, lies 5 mm from the rule.
 * - The dealer's second and third cards were the middle of everything that came to rest before him, cards being collected
 *   and cards drawn later among them (9 and 10 cm of spread). The ten rounds where his first two cards are seen leaving
 *   the shoe say the same for both dealers: the second lies beside the first, 6.7 cm at his left. His first card's lie is
 *   those ten's (0.5 degrees; the 4.8 of all eighteen had three cards lying across among them).
 */
const MEASURED_CARDS: Record<string, LiveCard> = {
  'D.C1': card(-0.0272, -1.3601, 0.5, 'mätt, vridningen ur de tio rundor där hans två första kort syns lämna skon', 18, [0.042, 0.054]),
  'P1.C1': card(0.4265, -1.2306, 51.3, 'mätt', 14, [0.021, 0.066]),
  'P1.C2': card(0.4156, -1.2762, 51.3, 'mätt, vridningen som P1.C1', 11, [0.018, 0.025]),
  // (Danilo lägger plats 1:s tredje kort så, i sidled och ut igen, där raden annars går in i den klara biten framför skon)
  'P1.C3': card(0.4612, -1.2739, 55.1, 'mätt', 5, [0.043, 0.039]),
  'P2.C1': card(0.2922, -1.1044, 30.0, 'mätt', 14, [0.006, 0.025]),
  'P2.C2': card(0.2974, -1.1509, 30.1, 'mätt', 11, [0.004, 0.008]),
  'P3.C1': card(0.1575, -1.0402, 13.9, 'mätt', 6, [0.031, 0.037]),
  'P3.C2': card(0.1804, -1.0839, 12.4, 'mätt', 4, [0.006, 0.01]),
  'P4.C1': card(0.0155, -1.0251, 177.7, 'mätt', 11, [0.009, 0.026]),
  'P4.C2': card(0.044, -1.0648, 179.0, 'mätt', 9, [0.008, 0.012]),
  'P7.C1': card(-0.4206, -1.2185, 129.3, 'mätt, vridningen spegel av P1.C1', 6, [0.01, 0.107]),
  'P7.C2': card(-0.3732, -1.2157, 136.0, 'mätt', 5, [0.029, 0.003]),
};
/** The seats whose first card is the mirror image of the better measured seat's across the table's midline (liveMirror). */
const MIRRORED_SEATS: Record<number, number> = {5: 3, 6: 2};
/**
 * The set-up, copied from live-bj/data/uppsattning.json of 2026-11-27 (the shoe measured again the same day: its front, its
 * bed and the next card). The card places are laid just below it (layCards), from the measured ones and the rule.
 */
export const LIVE: LiveSetup = {
  camera: LIVE_CAMERA,
  edge: [0, 0, -1.5375],
  felt: {centre: [0.002, 0, -1.5531], radius: 0.7295, edgeZ: -1.5375, frontZ: -0.824, depth: 0.714, widthAtEdge: 1.459},
  rail: {width: 0.065, above: 0.021, below: 0.015},
  shelf: {left: -0.403, back: 0.332},
  shoe: {
    foot: {byDealer: [0.427, 0, -1.4842], towardPlayers: [0.4521, 0, -1.3844], back: [0.7162, 0, -1.4577]},
    length: 0.274, width: 0.103, backHeight: 0.117, frontHeight: 0.061, plateLean: (90 - 33.4) * D, windowLift: 0.003, bedLean: 13.4 * D, deckLength: 0.18,
    frontCorners: [[0.427, 0, -1.4842], [0.4521, 0, -1.3844], [0.4907, 0.0617, -1.3941], [0.4663, 0.0601, -1.4941]],
  },
  clearPiece: {corners: [[0.3652, 0, -1.446], [0.4017, 0, -1.4618], [0.4311, 0, -1.3674], [0.3977, 0, -1.3589]], middle: [0.3989, 0, -1.4085]},
  box: {foot: [[-0.6481, 0, -1.4543], [-0.5725, 0, -1.458], [-0.5749, 0, -1.5506]], width: 0.076, depth: 0.093, height: (0.159 + 0.156) / 2, wall: 0.0015, pile: 0.03},
  cutCard: {middle: [-0.5737, 0, -1.4042], size: [0.0479, 0.0863]},
  tray: null,
  betMarks: [[0.4991, 0, -1.1392], [0.3363, 0, -1.0013], [0.173, 0, -0.9295], [0.0004, 0, -0.9074], [-0.1711, 0, -0.9279], [-0.3347, 0, -0.9978], [-0.4967, 0, -1.1335]],
  cardRule: {right: 0.029, toDealer: 0.038, dealerSide: 0.067, clear: 0.003, tight: 0.018, armRoom: 0.05, ringClear: 0.039},
  cards: {}, // (laid just below, by layCards: the measured places and the rule need the table they lie on)
  dealer: {
    sits: false,
    behindEdge: 0.2,
    styles: {
      danilo: {
        shouldersMiddle: [0.033, 0.318, -1.738], shoulderWidth: 0.357, eyesOverFelt: 0.509,
        head: {chinToCrown: 0.228, chinOverShoulders: 0.063, eyesOverShoulders: 0.191}, behindEdgeEstimated: 0.065, arm: {upper: 0.266, fore: 0.219},
        handsAtRest: [
          {left: 'plats 2', right: 'lyft', times: 4, seconds: 18.1, leftGrip: [0.224, 0, -1.2423], rightGrip: null},
          {left: 'plats 1', right: 'lyft', times: 4, seconds: 17.1, leftGrip: [0.3207, 0, -1.3086], rightGrip: null},
          {left: 'egna kort', right: 'plats 7', times: 3, seconds: 14.6, leftGrip: [-0.0805, 0, -1.4619], rightGrip: [-0.531, 0, -1.2734]},
          {left: 'egna kort', right: 'lådan', times: 3, seconds: 9.8, leftGrip: [-0.0473, 0, -1.4688], rightGrip: [-0.5336, 0, -1.3121]},
        ],
        leftAtShoe: {reaches: 58, onFelt: [0.4683, 0, -1.5765], spread: [0.075, 0.071], atFront: [0.4323, 0.0475, -1.4552], offCard: 0.035},
      },
      frasse: {
        shouldersMiddle: [0.046, 0.31, -1.738], shoulderWidth: 0.348, eyesOverFelt: 0.514,
        head: {chinToCrown: 0.21, chinOverShoulders: 0.089, eyesOverShoulders: 0.204}, behindEdgeEstimated: 0.158, arm: {upper: 0.228, fore: 0.195},
        handsAtRest: [
          {left: 'mot skon', right: 'lådan', times: 7, seconds: 61.3, leftGrip: [0.1815, 0, -1.4294], rightGrip: [-0.4809, 0, -1.3536]},
          {left: 'skon', right: 'egna kort', times: 9, seconds: 37.6, leftGrip: [0.3399, 0, -1.3561], rightGrip: [-0.1312, 0, -1.3596]},
          {left: 'plats 1', right: 'egna kort', times: 6, seconds: 27.6, leftGrip: [0.2647, 0, -1.2652], rightGrip: [-0.1327, 0, -1.3596]},
          {left: 'mot skon', right: 'egna kort', times: 4, seconds: 10.8, leftGrip: [0.1647, 0, -1.3902], rightGrip: [-0.1472, 0, -1.3561]},
        ],
        leftAtShoe: {reaches: 71, onFelt: [0.4482, 0, -1.5481], spread: [0.044, 0.074], atFront: [0.421, 0.0374, -1.4544], offCard: 0.04},
      },
    },
  },
  // The source estimate is 0.95 ± 0.10 m; its upper end lets the measured rigs stand with both soles on the floor.
  floor: {feltOverFloor: 1.05, giveOrTake: 0.1, seatOverFloor: 0.67},
};

// ---- the card places: one rule -----------------------------------------------------------------------------------
type XZ = [number, number];
/**
 * The table's midline, mätt from the bet marks: through the middle of seat 1 and 7, 2 and 6, 3 and 5 and seat 4's own
 * mark, with `across` the level direction from seat 7's side to seat 1's (the dealer's right to his left). The table lies
 * turned 0.3 degrees under the camera, so the line is not x = 0: the marks mirror each other across it within 2.3 mm.
 */
export function liveMidline(marks: Vec3[] = LIVE.betMarks): {through: Vec3; across: Vec3} {
  let ax = 0, az = 0, mx = marks[3][0], mz = marks[3][2];
  for (let i = 0; i < 3; i++) { const p = marks[i], q = marks[6 - i]; ax += p[0] - q[0]; az += p[2] - q[2]; mx += (p[0] + q[0]) / 2; mz += (p[2] + q[2]) / 2; }
  const n = Math.hypot(ax, az); return {through: [mx / 4, 0, mz / 4], across: [ax / n, 0, az / n]};
}
/** A point on the felt mirrored across the table's midline. */
export function liveMirror(p: Vec3, marks: Vec3[] = LIVE.betMarks): Vec3 { const {through: m, across: a} = liveMidline(marks), d = (p[0] - m[0]) * a[0] + (p[2] - m[2]) * a[2]; return [p[0] - 2 * d * a[0], p[1], p[2] - 2 * d * a[2]]; }
/** A card's lie (LiveCard.turn, degrees) mirrored across the table's midline. */
export function liveMirrorTurn(turn: number, marks: Vec3[] = LIVE.betMarks): number {
  const {across: a} = liveMidline(marks), l: XZ = [Math.sin(turn * D), Math.cos(turn * D)], d = l[0] * a[0] + l[1] * a[2];
  return ((Math.atan2(l[0] - 2 * d * a[0], l[1] - 2 * d * a[2]) / D) % 180 + 180) % 180;
}
/** The outline on the felt of a card lying at `at` with the lie `turn`, grown `clear` metres on every side. */
export function liveCardOutline(at: Vec3, turn: number, clear = 0): Vec3[] {
  const l: XZ = [Math.sin(turn * D), Math.cos(turn * D)], hw = CARD.width / 2 + clear, hh = CARD.height / 2 + clear;
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [at[0] + l[1] * a * hw + l[0] * b * hh, 0, at[2] - l[0] * a * hw + l[1] * b * hh] as Vec3);
}
/** Whether two convex outlines on the felt overlap (they may touch). */
export function liveOverlap(A: Vec3[], B: Vec3[]): boolean {
  for (const Q of [A, B]) for (let i = 0; i < Q.length; i++) {
    const k = Q[(i + 1) % Q.length], n: XZ = [-(k[2] - Q[i][2]), k[0] - Q[i][0]], on = (q: Vec3) => q[0] * n[0] + q[2] * n[1];
    if (Math.max(...A.map(on)) <= Math.min(...B.map(on)) || Math.max(...B.map(on)) <= Math.min(...A.map(on))) return false;
  }
  return true;
}
/** What stands or lies on the felt that no card is laid on: the shoe's foot, the clear piece before it, the box and the cut card before the box, each with its outline. */
export function liveObstacles(t: LiveSetup = LIVE): {name: string; outline: Vec3[]}[] {
  const fourth = (a: Vec3, b: Vec3, c: Vec3): Vec3 => [a[0] + c[0] - b[0], 0, a[2] + c[2] - b[2]], f = t.shoe.foot, b = t.box.foot, c = t.cutCard;
  return [{name: 'skon', outline: [f.byDealer, f.towardPlayers, f.back, fourth(f.byDealer, f.towardPlayers, f.back)]}, {name: 'den klara biten', outline: t.clearPiece.corners},
    {name: 'lådan', outline: [b[0], b[1], b[2], fourth(b[0], b[1], b[2])]},
    {name: 'skärkortet', outline: [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => [c.middle[0] + x * c.size[0] / 2, 0, c.middle[2] + z * c.size[1] / 2] as Vec3)}];
}
/** What liveCardBlocked answers where the shoe stands between the dealer's right arm and the card. */
const ARM = 'skon står i armens väg';
/** The dealer's right shoulder over the felt, the mean of the two källor (LIVE.dealer.styles): where the arm that lays the cards starts. */
export function liveRightShoulder(t: LiveSetup = LIVE): Vec3 {
  const s = Object.values(t.dealer.styles), mean = (f: (d: LiveDealer) => number) => s.reduce((sum, d) => sum + f(d), 0) / s.length;
  return [mean(d => d.shouldersMiddle[0] - d.shoulderWidth / 2), mean(d => d.shouldersMiddle[1]), mean(d => d.shouldersMiddle[2])];
}
/** The shortest way on the felt between the stretch a–b and a convex outline (0 where they cross). */
function wayToOutline(a: Vec3, b: Vec3, q: Vec3[]): number {
  const far = (p: Vec3, c: Vec3, d: Vec3) => { const ex = d[0] - c[0], ez = d[2] - c[2], u = Math.max(0, Math.min(1, ((p[0] - c[0]) * ex + (p[2] - c[2]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(p[0] - c[0] - ex * u, p[2] - c[2] - ez * u); };
  if ((a[0] !== b[0] || a[2] !== b[2]) && liveOverlap([a, b], q)) return 0; // (a point has no side to tell overlap by: its distance to the outline is enough here)
  return Math.min(...q.flatMap((c, i) => { const d = q[(i + 1) % q.length]; return [far(a, c, d), far(b, c, d), far(c, a, b), far(d, a, b)]; }));
}
/**
 * What is in the way of a card laid as `c` at the place `id` among the places `cards` (null: nothing): the shoe, the clear
 * piece, the box or the cut card, the felt's edge, a card of another row (another seat's or the dealer's), each `clear`
 * metres or nearer; a bet ring (the card within cardRule.ringClear of a bet mark's middle); a card of its own row nearer
 * than `own` metres, which would lie under it with its corner hidden; or, for a player's card, the shoe standing in the
 * arm's way (the straight way from the dealer's right shoulder to the card within cardRule.armRoom of the shoe's foot).
 */
export function liveCardBlocked(id: string, c: {at: Vec3; turn: number}, cards: Record<string, {at: Vec3; turn: number}>, clear = LIVE.cardRule.clear, own = 0, t: LiveSetup = LIVE): string | null {
  const row = id.split('.')[0], grown = liveCardOutline(c.at, c.turn, clear);
  for (const o of liveObstacles(t)) if (liveOverlap(grown, o.outline)) return o.name;
  if (row !== 'D' && wayToOutline(liveRightShoulder(t), c.at, liveObstacles(t)[0].outline) < t.cardRule.armRoom) return ARM;
  const ring = t.betMarks.findIndex(m => wayToOutline(m, m, liveCardOutline(c.at, c.turn)) < t.cardRule.ringClear);
  if (ring >= 0) return `insatsringen vid plats ${ring + 1}`;
  if (grown.some(p => Math.hypot(p[0] - t.felt.centre[0], p[2] - t.felt.centre[2]) > t.felt.radius || p[2] < t.felt.edgeZ)) return 'filtens kant';
  for (const [other, o] of Object.entries(cards)) {
    if (other === id) continue;
    if (other.split('.')[0] !== row) { if (liveOverlap(grown, liveCardOutline(o.at, o.turn))) return other; }
    else if (Math.hypot(o.at[0] - c.at[0], o.at[2] - c.at[2]) < own) return other;
  }
  return null;
}
/**
 * The ways a row's next card is tried, in order, as steps of cardRule to the player's right and toward the dealer, with
 * the words its place then says. First the film's own step; where something is in the way, straight toward the dealer;
 * then toward the dealer and to the other side; then sideways and out again, as seat 1's third card lies in the film; then
 * out to the other side and straight out; and last the same ways at half the step, the row laid tighter.
 */
const ROW_STEPS: [number, number, string][] = [[1, 1, 'ett steg från %'], [0, 1, 'rakt in från %'], [-1, 1, 'in och åt andra sidan från %'], [1, -1, 'i sidled och ut från %, som P1.C3 i filmen'], [-1, -1, 'ut åt andra sidan från %'], [0, -1, 'rakt ut från %'],
  [0.5, 0.5, 'ett halvt steg från %, tätare'], [0, 0.5, 'ett halvt steg rakt in från %, tätare'], [-0.5, 0.5, 'ett halvt steg in och åt andra sidan från %, tätare'], [0.5, -0.5, 'ett halvt steg i sidled och ut från %, tätare']];
/**
 * Every card place, seven a seat and seven for the dealer (Jakob 2026-11-29: one rule for where the cards land, for all
 * seven cards): the measured places as they are, seat 5's and 6's first card the mirror image of seat 3's and 2's, and
 * every other card one step from the card before it in the row's own lie (cardRule; the row's lie is its first card's).
 * Where the step would put the card `clear` or nearer to the shoe, the clear piece, the box, the cut card, the felt's edge,
 * the dealer's cards or another seat's row, on a bet ring, or behind the shoe from the arm that lays it (liveCardBlocked),
 * the row folds: the next of ROW_STEPS that is free. The cards are laid in the
 * order they are dealt (every seat's second card, then every seat's third), seat 1 first, so a later card gives way to an
 * earlier. The dealer's row is laid first: his second card beside the first at his left, the rest at his right.
 */
function layCards(t: LiveSetup, measured: Record<string, LiveCard>, mirrored: Record<number, number>): Record<string, LiveCard> {
  const {right, toDealer, dealerSide, clear, tight} = t.cardRule, r4 = (v: number) => Math.round(v * 1e4) / 1e4, {across: a} = liveMidline(t.betMarks);
  const mirror = (p: Vec3): Vec3 => { const q = liveMirror(p, t.betMarks); return [r4(q[0]), 0, r4(q[2])]; }, mirrorTurn = (turn: number) => Math.round(liveMirrorTurn(turn, t.betMarks) * 10) / 10;
  const laid: Record<string, LiveCard> = {};
  // the dealer's row, along the table's own cross direction
  const d1 = measured['D.C1']; laid['D.C1'] = d1;
  for (let k = 2; k <= 7; k++) { const steps = k === 2 ? 1 : 2 - k;
    laid[`D.C${k}`] = {at: [r4(d1.at[0] + a[0] * dealerSide * steps), 0, r4(d1.at[2] + a[2] * dealerSide * steps)], turn: d1.turn, landings: 0, spread: [0, 0],
      turnFrom: k === 2 ? 'ur regeln: bredvid D.C1, ett steg åt dealerns vänster' : `ur regeln: bredvid ${k === 3 ? 'D.C1' : `D.C${k - 1}`}, ett steg åt dealerns höger`}; }
  // every seat's first card: its own, or the mirrored seat's
  for (let s = 1; s <= 7; s++) { const own = measured[`P${s}.C1`], from = mirrored[s];
    laid[`P${s}.C1`] = own ?? {at: mirror(measured[`P${from}.C1`].at), turn: mirrorTurn(measured[`P${from}.C1`].turn), turnFrom: `spegel av P${from}.C1`, landings: 0, spread: [0, 0]}; }
  for (let k = 2; k <= 7; k++) for (let s = 1; s <= 7; s++) {
    const id = `P${s}.C${k}`, first = laid[`P${s}.C1`], before = laid[`P${s}.C${k - 1}`];
    if (measured[id]) { laid[id] = measured[id]; continue; }
    // the row's own directions: out toward the player along its first card's long side, and the player's right
    let out: XZ = [Math.sin(first.turn * D), Math.cos(first.turn * D)];
    if (out[0] * (first.at[0] - t.felt.centre[0]) + out[1] * (first.at[2] - t.felt.centre[2]) < 0) out = [-out[0], -out[1]];
    const toRight: XZ = [out[1], -out[0]], inTheWay: string[] = [];
    for (const [sideways, inward, words] of ROW_STEPS) {
      const at: Vec3 = [r4(before.at[0] + toRight[0] * right * sideways - out[0] * toDealer * inward), 0, r4(before.at[2] + toRight[1] * right * sideways - out[1] * toDealer * inward)];
      const stop = liveCardBlocked(id, {at, turn: first.turn}, laid, clear, Math.abs(inward) < 1 ? tight : toDealer - 0.002, t);
      if (stop) { inTheWay.push(stop); continue; }
      laid[id] = {at, turn: first.turn, landings: 0, spread: [0, 0], turnFrom: `ur regeln: ${words.replace('%', `P${s}.C${k - 1}`)}${inTheWay.length ? ` (${inTheWay[0] === ARM ? ARM : `${inTheWay[0]} i vägen`})` : ''}`}; break;
    }
    if (!laid[id]) throw Error(`Kortplatsen ${id} får inte plats på filten: ${inTheWay.join(', ')} i vägen.`);
  }
  // in the order they are read: the dealer's, then seat by seat
  return Object.fromEntries(['D', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'].flatMap(row => [1, 2, 3, 4, 5, 6, 7].map(k => [`${row}.C${k}`, laid[`${row}.C${k}`]])));
}
LIVE.cards = layCards(LIVE, MEASURED_CARDS, MIRRORED_SEATS);

// ---- what follows from it ----------------------------------------------------------------------------------------
/** The shoe's pose (standarden/space.ts ShoePose): the front corner toward the players, the way to the back, and across to the far wall. */
export function liveShoePose(s: LiveSetup['shoe'] = LIVE.shoe): ShoePose {
  const f = s.foot.towardPlayers, b = s.foot.back, n = Math.hypot(b[0] - f[0], b[2] - f[2]), back: Vec3 = [(b[0] - f[0]) / n, 0, (b[2] - f[2]) / n];
  return {front: f, back, far: [back[2], 0, -back[0]], footLength: n}; // across, away from the camera (-z): toward the dealer's corner
}
/**
 * The next card in the shoe, as the film shows it: in the clear front's window, back out, lying with its long side across
 * the shoe and its short side up the front, leaning back as the front does (plateLean), in the middle of the shoe, its
 * lower edge windowLift over the felt where the bed begins and `behind` metres inside the front's outer face. Its middle
 * then lies within 2 mm of where the measurement has it (live-bj uppsattning.json shoe.card_when_drawn: its back's printed
 * pattern is 78 mm across the shoe and 52 mm up the front). The finger takes it there and draws it down the front (-short)
 * and out under it onto the felt, toward the table's middle (-liveShoePose().back). The rest of the deck lies behind it
 * along the bed (bedLean, deckLength). Its centre, the direction of its long side (across, toward the far wall), of its
 * short side (up the front) and out of the front.
 */
export function liveShoeCard(s: LiveSetup['shoe'] = LIVE.shoe, behind = 0.001): {centre: Vec3; long: Vec3; short: Vec3; out: Vec3} {
  const pose = liveShoePose(s), c = Math.cos(s.plateLean), n = Math.sin(s.plateLean), b = pose.back, f = pose.front, w = pose.far;
  const short: Vec3 = [b[0] * c, n, b[2] * c], out: Vec3 = [-b[0] * n, c, -b[2] * n], along = s.windowLift / n + CARD.width / 2;
  const mid: Vec3 = [f[0] + w[0] * s.width / 2, 0, f[2] + w[2] * s.width / 2];
  return {centre: [mid[0] + short[0] * along - out[0] * behind, short[1] * along - out[1] * behind, mid[2] + short[2] * along - out[2] * behind], long: w, short, out};
}
/** The box's middle on the felt and its turn (radians, the near side's direction from +x toward -z). */
export function liveBox(b: LiveSetup['box'] = LIVE.box): {centre: Vec3; turn: number} {
  const [frontRight, frontLeft, backLeft] = b.foot, a = Math.atan2(-(frontLeft[2] - frontRight[2]), frontLeft[0] - frontRight[0]), c = Math.atan2(-(backLeft[2] - frontLeft[2]), backLeft[0] - frontLeft[0]) - Math.PI / 2;
  return {centre: [(frontRight[0] + backLeft[0]) / 2, 0, (frontRight[2] + backLeft[2]) / 2], turn: (a + c) / 2};
}
/** A card place's heading for standarden/space.ts cardCorners (radians: positive turns the card's far end toward the picture's right). */
export const liveCardHeading = (c: LiveCard) => -(c.turn > 90 ? c.turn - 180 : c.turn) * D;
/** The four corners of a card lying at a card place, as cardCorners gives them. */
export const liveCardCorners = (id: string): Vec3[] | null => { const c = LIVE.cards[id]; return c ? cardCorners(c.at, liveCardHeading(c)) : null; };
