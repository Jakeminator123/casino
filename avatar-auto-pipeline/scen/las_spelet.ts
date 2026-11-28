// Reads the game's own measures out of blackjack-dealer's code and writes them as one JSON file: the numbers that
// scen/gen_standard.py turns into scen/standard.yaml. It only reads. The game is found beside this project in the
// repo (../blackjack-dealer), never by a path to one computer.
//   node scen/las_spelet.ts <out.json>
// The standard is the live table (src/table-live.ts, measured on a film of a real table), the card is src/space.ts's,
// the bet ring src/standard.ts's, the chips the game's, and the doll grunddockan (src/standard.ts dockor, dealer3d/src/doll.ts
// GRUND), which carries every motion and which a person's doll is built on.
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const game = path.resolve(import.meta.dirname, '..', '..', 'blackjack-dealer');
const load = (file: string) => import(pathToFileURL(path.join(game, file)).href);
const out = process.argv[2];
if (!out) { console.error('Skriv så här: node scen/las_spelet.ts <utfil.json>'); process.exit(1); }

const live = await load('src/table-live.ts'), space = await load('src/space.ts'), standard = await load('src/standard.ts');
const chips = await load('src/game3d-chips.ts'), doll = await load('dealer3d/src/doll.ts');
const LIVE = live.LIVE;
// The dolls that sit at the live table: the standard's (grunddockan).
const dolls: Record<string, unknown> = {};
for (const name of standard.STANDARD.dockor as string[]) {
  const own = doll.LIVE_DOLLS?.[name];
  if (!own) throw Error(`dealer3d/src/doll.ts har ingen docka ${name} (src/standard.ts dockor).`);
  dolls[name] = {upperArm: own.upperArm, forearm: own.forearm, reach: own.reach, mostLean: own.mostLean, mostTwist: own.mostTwist,
    hipBelowFelt: own.hipBelowFelt, behindEdge: own.place.behindEdge, x: own.place.x, shoulderHeight: own.place.shoulderHeight};
}
const dump = {
  LIVE, frame: live.liveFrame(), shoePose: live.liveShoePose(), shoeCard: live.liveShoeCard(), box: live.liveBox(),
  CARD: space.CARD, BET: standard.BET, CHIP_RADIUS: chips.CHIP_RADIUS, CHIP_HEIGHT: chips.CHIP_HEIGHT, dolls,
};
writeFileSync(out, JSON.stringify(dump, null, 1));
console.log(`Spelets mått lästa: livebordet, ${Object.keys(LIVE.cards).length} kortplatser, kameran ${LIVE.camera.height} m över filten, dockan ${Object.keys(dolls).join(' och ')}.`);
