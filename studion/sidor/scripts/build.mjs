// One build of the studio at a time (the build lock, scripts/lock.mjs): several builders work in the studio at once and
// each wants to see its page, and two builds in the same folder at the same moment destroy each other. A second caller
// waits its turn; so does a type check run by itself (npm run types), which writes the route types a build reads.
//
// node scripts/build.mjs: the studio (out/, served by the lab server), after the type check (scripts/types.mjs, run here
// under the lock this build holds): a build with type errors stops before it touches out/.
import {rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {takeBuildLock} from './lock.mjs';
import {check} from './types.mjs';

const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
await takeBuildLock();

// At most four workers (AGENTS: the machine is shared with the lab server and other sessions). Next 16 takes its default
// worker count, when next.config.ts sets no experimental.cpus, as CIRCLE_NODE_TOTAL − 1 (else the cores − 1, 15 here), and
// reads that variable for nothing else (next/dist/server/config-shared.js).
process.env.CIRCLE_NODE_TOTAL = '5';
// The route types Next generated last time name every page that existed then: after a page is removed they point at a file
// that is gone and fail the type check ("Cannot find module '../../../app/<sida>/page.js'"). The development server's are
// cleared here; the build's own are written anew by the type check, which comes first (scripts/types.mjs).
rmSync(resolve('.next/dev/types'), {recursive: true, force: true});
if (check([]) !== 0) {
  console.error('Typkontrollen hittade fel (ovan): studion byggs inte, och den byggda studion är orörd.');
  process.exit(1);
}
// Run Next in this process so a launcher cannot die while its child still owns the build output.
process.argv = [process.execPath, next, 'build'];
await import(pathToFileURL(next).href);
