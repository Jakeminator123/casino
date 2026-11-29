// Reads the standard's measures (standarden/) and the doll's (dockan/kropp/) out of the code and writes them as one
// JSON file: the numbers that dockan/bygge/gen_standard.py turns into dockan/bygge/standard.yaml. It only reads. The folders are found
// beside this project in the repo, never by a path to one computer.
//   node dockan/bygge/las_standarden.ts <out.json>
// The standard is the live table (standarden/table-live.ts, measured on a film of a real table), the card is standarden/space.ts's,
// the bet ring standarden/standard.ts's, and the doll grunddockan (standarden/standard.ts dockor, dockan/kropp/doll.ts GRUND), which
// carries every motion and which a person's doll is built on.
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const casino = path.resolve(import.meta.dirname, '..', '..');
const load = (file: string) => import(pathToFileURL(path.join(casino, file)).href);
const out = process.argv[2];
if (!out) { console.error('Skriv så här: node dockan/bygge/las_standarden.ts <utfil.json>'); process.exit(1); }

const live = await load('standarden/table-live.ts'), space = await load('standarden/space.ts'), standard = await load('standarden/standard.ts');
const doll = await load('dockan/kropp/doll.ts');
const LIVE = live.LIVE;
// The dolls that sit at the live table: the standard's (grunddockan).
const dolls: Record<string, unknown> = {};
for (const name of standard.STANDARD.dockor as string[]) {
  const own = doll.LIVE_DOLLS?.[name];
  if (!own) throw Error(`dockan/kropp/doll.ts har ingen docka ${name} (standarden/standard.ts dockor).`);
  dolls[name] = {upperArm: own.upperArm, forearm: own.forearm, reach: own.reach, mostLean: own.mostLean, mostTwist: own.mostTwist,
    hipBelowFelt: own.hipBelowFelt, behindEdge: own.place.behindEdge, x: own.place.x, shoulderHeight: own.place.shoulderHeight};
}
const dump = {
  LIVE, frame: live.liveFrame(), shoePose: live.liveShoePose(), shoeCard: live.liveShoeCard(), box: live.liveBox(),
  CARD: space.CARD, BET: standard.BET, dolls,
};
writeFileSync(out, JSON.stringify(dump, null, 1));
console.log(`Standardens mått lästa: livebordet, ${Object.keys(LIVE.cards).length} kortplatser, kameran ${LIVE.camera.height} m över filten, dockan ${Object.keys(dolls).join(' och ')}.`);
