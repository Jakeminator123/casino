// The judge's material (the skill doma, .claude/skills/doma/SKILL.md) for a film, a picture or a whole proof folder:
// domen/domare/underlag.py once per film (a sheet of every third frame whole; per figure mat.py's measures of shaking,
// the face's shape over time, the gaze and the hands' bones; close-ups of the face and each hand for every second
// frame where something happens; titta-har.txt that says where to look) and once per large picture (full-size pieces).
// Spends nothing, opens no browser, changes nothing it reads.
//   node domen/domare/underlag.ts <film.mp4 | bild.png | provmapp> [--ut <mapp>] [--delar CxR] [--steg 1] [--bara a.mp4,b.png] [--utan-matt]
// Writes into slask/domen/domare/<provet>/<filen>/ unless --ut names a folder (the tool's own paths are counted from
// the repo root, found from this file's place; the film and --ut from where the command is typed),
// and underlag.txt there with every film's titta-har.txt. --delar overrides the panels found (2x1: two films side by side);
// --utan-matt makes only the sheets (a film laid beside its source).
// A film of a real dealer is read only with --ut inside live-bj/rutor/, which Git ignores: its frames never go into a
// proof, assets/, Git or a service. Where a file lies is decided by its REAL path on the disk, by the same test as for
// what may leave the computer (lagret/may-leave.ts): a file that does not really lie in the repo under no folder named
// live-bj or private, with one name on the disk, is taken for the live table's (a link, a junction or a hard link can
// lead there from slask/), and so is an --ut that is written inside live-bj/rutor/ but really lies elsewhere. Every file
// is read at its real path. Tests: domen/tester/underlag.test.ts.
import {spawn} from 'node:child_process';
import {existsSync, readdirSync, readFileSync, realpathSync, statSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mayLeave} from '../../lagret/may-leave.ts';

const SELF = fileURLToPath(import.meta.url);
const CASINO = path.resolve(import.meta.dirname, '../..');
const PY = path.join(CASINO, 'live-bj/python/.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const SCRIPT = path.join(CASINO, 'domen/domare/underlag.py');
const AT_ONCE = 3;   // films measured at the same time (each runs mat.py once per panel)
const USAGE = 'node domen/domare/underlag.ts <film.mp4 | bild.png | provmapp> [--ut <mapp>] [--delar CxR] [--steg 1] [--bara a.mp4,b.png]';

/** A file to read: its name as given (for the material's names) and its real path (the one read). */
export type Source = {file: string; real: string};
/** What a run reads and where it writes, or why it is refused. */
export type Plan = {sources: Source[]; out: string; proofName: string; why: null} | {why: string};

/** Where a path really lies: its real path, or, for one not made yet, its nearest folder's real path and the rest. */
function realOrPlanned(p: string): string {
  const rest: string[] = [];
  for (let at = path.resolve(p); ; at = path.dirname(at)) {
    try { return path.join(realpathSync.native(at), ...rest.reverse()); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT' || path.dirname(at) === at) throw error; rest.push(path.basename(at)); }
  }
}
const inside = (parent: string, child: string) => { const r = path.relative(parent, child); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };

/**
 * What a run on target reads, and where its material goes (o.ut, or slask/domen/domare/<the proof>/ in root). A file
 * whose frames may not leave the live table's folder (mayLeave refuses it) is read only when the material really goes
 * inside live-bj/rutor/; else the run is refused, and nothing is read or written.
 */
export function plan(target: string, o: {ut?: string; bara?: string[]} = {}, root: string = CASINO): Plan {
  if (!target || !existsSync(target)) return {why: USAGE};
  const isDir = statSync(target).isDirectory();
  const files = (isDir ? readdirSync(target).map((f) => path.join(target, f)) : [target])
    .filter((f) => /\.(mp4|png|jpg)$/i.test(f) && statSync(f).isFile())
    .filter((f) => !o.bara || o.bara.includes(path.basename(f)))
    .sort();
  // the proof's name: its folder, or the folder above a slask proof's prov/ (slask/<projekt>/granska/<namn>/prov/)
  const folder = isDir ? path.resolve(target) : path.dirname(path.resolve(target));
  const proofName = path.basename(folder) === 'prov' ? path.basename(path.dirname(folder)) : path.basename(folder);
  const out = path.resolve(o.ut ?? path.join(root, 'slask', 'domen', 'domare', proofName));
  const rutor = realOrPlanned(path.join(root, 'live-bj', 'rutor')), toRutor = inside(rutor, realOrPlanned(out));
  const sources: Source[] = [];
  for (const file of files) {
    const may = mayLeave(file, root, ['']);
    if (may.real) { sources.push({file, real: may.real}); continue; }
    if (!toRutor) return {why: `${path.basename(file)} ${may.why}: en film eller bild som kan vara ur livebordet (riktiga dealrar) läses bara med --ut som verkligen ligger inne i live-bj/rutor/, som Git inte har.${may.why === 'ligger utanför repot' ? ' Ligger den i en annan utcheckning: kör verktyget där.' : ''}`};
    sources.push({file, real: realpathSync.native(file)});
  }
  return {sources, out, proofName, why: null};
}

function run(s: Source, out: string, args: string[], option: (name: string) => string | undefined): Promise<string> {
  const film = /\.mp4$/i.test(s.file);
  const dir = path.join(out, path.basename(s.file).replace(/\.[^.]+$/, ''));
  const extra = film ? ['--delar', option('--delar') ?? 'auto', '--steg', option('--steg') ?? '1', ...(args.includes('--utan-matt') ? ['--utan-matt'] : [])] : [];
  return new Promise((resolve) => {
    const child = spawn(PY, ['-I', SCRIPT, film ? 'film' : 'bild', s.real, film ? dir : path.join(out, 'bilder'), ...extra], {stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
    let said = '';
    child.stdout.on('data', (d) => { said += d; });
    child.stderr.on('data', (d) => { said += d; });
    // (a Python that does not start is said as a stop, like one that stops)
    child.on('error', (error) => { said += `\n${error.message}`; });
    child.on('close', (code) => {
      const head = `== ${path.basename(s.file)}${code ? ` (STANNADE, kod ${code})` : ''}`;
      console.log(`${head}${film && !code ? ` → ${path.relative(process.cwd(), dir)}` : ''}`);
      const words = film && !code && existsSync(path.join(dir, 'titta-har.txt')) ? readFileSync(path.join(dir, 'titta-har.txt'), 'utf8') : said.trim();
      resolve(`${head}\n${words}\n`);
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  const args = process.argv.slice(2);
  const option = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const target = args.find((a, i) => !a.startsWith('--') && !['--ut', '--delar', '--steg', '--bara'].includes(args[i - 1] ?? ''));
  const p = plan(target ?? '', {ut: option('--ut'), bara: option('--bara')?.split(',').map((s) => s.trim()).filter(Boolean)});
  if (p.why !== null) { console.error(p.why); process.exit(2); }
  if (!existsSync(PY)) {
    console.error('Python-miljön saknas (live-bj/python/.venv); live-bj/python/README.md säger hur den görs.');
    process.exit(2);
  }
  mkdirSync(p.out, {recursive: true});
  const results: string[] = new Array(p.sources.length);
  let next = 0;
  await Promise.all(Array.from({length: Math.min(AT_ONCE, p.sources.length)}, async () => {
    while (next < p.sources.length) {
      const i = next++;
      results[i] = await run(p.sources[i], p.out, args, option);
    }
  }));
  writeFileSync(path.join(p.out, 'underlag.txt'), `Underlag för domaren: ${p.proofName} (${p.sources.length} filer). Måtten säger var det är värt att titta; domen fälls med ögat.\n\n${results.join('\n')}`);
  console.log(`Underlaget ligger i ${path.relative(process.cwd(), p.out) || p.out}; underlag.txt samlar det.`);
}
