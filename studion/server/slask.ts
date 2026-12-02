// The studio's scratch folder (slasken): slask/studion in the casino repo's slask, or the folder DEALER_SLASK names.
// Git ignores it and it lies outside the project's own folder (REPO: studion/, which the cleaning never works inside), and everything in it is temporary: `npm run stada`
// (slask/slask.ts stada --studion) deletes what has not changed for three days, except granska/, and `node slask/slask.ts`
// lists every folder (casino/AGENTS.md, "Tillfälligt och producerat"). The Python scripts compute the same path themselves.
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SLASK = path.resolve(process.env.DEALER_SLASK || path.join(REPO, '..', 'slask', 'studion'));
