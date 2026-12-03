// The hired machine's own small service for filmen/klipp-runpod.ts. It runs in the machine's own clone of the public
// repo at the commit the run names: the pod's start command (klipp-runpod.ts BOOT) clones it and starts this file, so
// the code, the registers and the paid originals come from GitHub, and nothing of this computer's files is sent. The
// machine sets itself up (FFmpeg with libx264 and libvpx-vp9, Python with NumPy and OpenCV), then makes the clips with
// filmen/klipp.ts: one worker per list of ids, each in its own working copy of the clone (git worktree), since klipp.ts
// makes one clip at a time per checkout and the Python tools keep their caches per original in the checkout's .runtime/.
//
//   node filmen/klipp-runpod-maskin.ts        on the machine, from the clone's root, with KLIPP_SECRET in the environment
//
// Every call carries the run's secret in the header HEADER; any other call gets 403 and nothing more.
//   GET  /lage      the stage (installerar, redo, arbetar, klar, foll), the setup's last lines, and per worker: its ids,
//                   the clips done, and the ones that did not go with the reason klipp.ts gave
//   POST /start     {person, kamera, variant, arbetare: [[id …] …]}: one worker per list, once
//   GET  /manifest  every finished file of every worker (the file and its key, both there: klipp.ts writes the key
//                   last): [{namn, bytes, sha256}], sorted by name
//   POST /arkiv     {namn: [...]}: those files back to back in that order, each exactly its manifest's bytes; the one
//                   that asks splits them by the manifest and checks each sha256
// Test: filmen/tester/klipp-runpod.test.ts runs this service on this computer with a made-up setup and made-up workers.
import {createServer, type IncomingMessage, type Server, type ServerResponse} from 'node:http';
import {spawn} from 'node:child_process';
import {createHash, timingSafeEqual} from 'node:crypto';
import {createReadStream, existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {rm} from 'node:fs/promises';
import path from 'node:path';
import {KLIPP} from './klipp.ts';

/** The machine's port, as the pod's ports name it ('8000/http'), and the header that carries the run's secret. */
export const PORT = 8000, HEADER = 'x-klipp-runpod';
/** A person's, a camera's and a variant's name (as filmen/klipp.ts NAMN). */
export const NAMN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** A clip row's id: words of small letters, digits and hyphens, with a slash between (beslut/01-peka). */
export const ID = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;
/** A file of a clip folder that may travel: a clip (its id with -- for the slash, its steps, .mp4 or .webm) or its key. */
export const FIL = /^[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:mp4|webm)(?:\.nyckel)?$/;
/** The job: the person, the camera, the variant (null: the cuts as they are) and each worker's ids. */
export type Uppdrag = {person: string; kamera: string; variant: string | null; arbetare: string[][]};
/** A finished file, as the manifest has it. */
export type Post = {namn: string; bytes: number; sha256: string};
/** A worker as /lage says it: its ids, the clips done, those that did not go and why, and its exit code once it is done. */
export type Arbetare = {nr: number; ider: number; klara: number; inte: {id: string; varfor: string}[]; kod: number | null; sist: string[]};
export type Lage = {steg: 'installerar' | 'redo' | 'arbetar' | 'klar' | 'foll'; fel: string | null; logg: string[]; arbetare: Arbetare[]};

/** The job as a call gives it, or why it is not one (each name and id by its pattern, each worker with at least one id, no id twice). */
export function uppdraget(body: unknown): Uppdrag | string {
  const b = body as Partial<Uppdrag> | null;
  if (!b || typeof b !== 'object' || Object.keys(b).some(k => !['person', 'kamera', 'variant', 'arbetare'].includes(k))) return 'uppdraget har bara person, kamera, variant och arbetare';
  if (typeof b.person !== 'string' || !NAMN.test(b.person) || typeof b.kamera !== 'string' || !NAMN.test(b.kamera)) return 'person och kamera skrivs med små bokstäver, siffror och bindestreck';
  if (b.variant !== null && (typeof b.variant !== 'string' || !NAMN.test(b.variant))) return 'varianten skrivs med små bokstäver, siffror och bindestreck, eller är null';
  if (!Array.isArray(b.arbetare) || !b.arbetare.length || b.arbetare.length > 64) return 'arbetare är en lista med 1 till 64 listor av id';
  const alla = b.arbetare.flat();
  if (b.arbetare.some(l => !Array.isArray(l) || !l.length) || alla.some(id => typeof id !== 'string' || !ID.test(id))) return 'varje arbetare har minst ett id, och ett id är små bokstäver, siffror, bindestreck och snedstreck';
  if (new Set(alla).size !== alla.length) return 'ett id står hos två arbetare';
  return {person: b.person, kamera: b.kamera, variant: b.variant, arbetare: b.arbetare as string[][]};
}

/** What klipp.ts said: a clip done per line ("gjord  <fil>", "fanns  <fil>"), and after "Gick inte:" one line per id that did not go. */
export function lasUtskrift(text: string): {klara: number; inte: {id: string; varfor: string}[]} {
  const rader = text.split(/\r?\n/), inte: {id: string; varfor: string}[] = [];
  const klara = rader.filter(r => /^(gjord|fanns) {2}\S/.test(r)).length;
  const fran = rader.indexOf('Gick inte:');
  if (fran >= 0) for (const r of rader.slice(fran + 1)) {
    const m = /^ {2}(\S+?): (.*)$/.exec(r);
    if (m) inte.push({id: m[1], varfor: m[2]});
  }
  return {klara, inte};
}

const sha256 = (fil: string) => new Promise<string>((klar, fel) => {
  const h = createHash('sha256');
  createReadStream(fil).on('data', d => h.update(d)).on('error', fel).on('end', () => klar(h.digest('hex')));
});

/**
 * The finished files in the given clip folders: a clip file and its key, both there and both by the pattern FIL (a
 * temporary file starts with a dot, and a clip being made has no key yet). By name; a name in two folders is taken once,
 * from the first. where: each name's folder. The sums are kept per name, size and time, and counted again on a change.
 */
const summor = new Map<string, {koll: string; sha256: string}>();
export async function manifestet(mappar: string[]): Promise<{poster: Post[]; var: Map<string, string>}> {
  const varFinns = new Map<string, string>();
  for (const mapp of mappar) {
    if (!existsSync(mapp)) continue;
    const namn = new Set(readdirSync(mapp));
    for (const n of namn) {
      if (!FIL.test(n) || n.endsWith('.nyckel') || !namn.has(`${n}.nyckel`) || varFinns.has(n)) continue;
      varFinns.set(n, mapp); varFinns.set(`${n}.nyckel`, mapp);
    }
  }
  const poster: Post[] = [];
  for (const n of [...varFinns.keys()].sort()) {
    const fil = path.join(varFinns.get(n)!, n), st = statSync(fil), koll = `${fil}|${st.size}|${st.mtimeMs}`;
    let s = summor.get(n);
    if (s?.koll !== koll) { s = {koll, sha256: await sha256(fil)}; summor.set(n, s); }
    poster.push({namn: n, bytes: st.size, sha256: s.sha256});
  }
  return {poster, var: varFinns};
}

/** How the service sets the machine up, makes a worker's working copy and runs a worker: the machine's own below, a test's made-up ones. */
export type Satt = {
  setup: (logg: (rad: string) => void) => Promise<void>;
  arbetskopia: (nr: number) => Promise<string>;
  kor: (mapp: string, args: string[], rad: (text: string) => void) => Promise<number>;
};

/**
 * The machine's own guard: when no call with the secret has come for tystMin minutes, the computer that hired the machine is
 * gone (asleep, switched off, without a network), and the machine destroys itself rather than stand and cost until someone
 * notices (Jakob 2026-12-03: the shutdown shall not hang on the computer at home). nu and varje are for a test.
 */
export type Vakt = {tystMin: number; forstor: () => Promise<void>; nu?: () => number; varje?: number};
/**
 * Destroys the pod this runs in, with what RunPod gives every pod about itself (RUNPOD_POD_ID and RUNPOD_API_KEY, a key
 * that reaches only this pod: docs.runpod.io/pods/references/environment-variables and /pods/manage-pods, read 2026-12-03).
 * Nothing of ours is needed on the machine for it. Three tries; throws when none got through.
 */
export async function forstorSig(env: NodeJS.ProcessEnv = process.env, hamta: typeof fetch = fetch): Promise<void> {
  const id = env.RUNPOD_POD_ID, key = env.RUNPOD_API_KEY;
  if (!id || !key) throw new Error('RUNPOD_POD_ID eller RUNPOD_API_KEY saknas: maskinen kan inte förstöra sig själv.');
  let sist = '';
  for (let n = 0; n < 3; n++) {
    try {
      const svar = await hamta(`https://api.runpod.io/v2/pods/${encodeURIComponent(id)}`, {method: 'DELETE', headers: {Authorization: `Bearer ${key}`}, signal: AbortSignal.timeout(30000)});
      if (svar.ok || svar.status === 404) return;
      sist = `HTTP ${svar.status}`;
    } catch (e) { sist = e instanceof Error ? e.message : String(e); }
  }
  throw new Error(`maskinen gick inte att förstöra inifrån (${sist})`);
}

/**
 * The service: answers only calls with the secret (HEADER), sets the machine up at once, and starts the workers on the
 * first /start. Gives the server, listening on port (0: any free one, for a test). With vakt it destroys the machine when
 * the one that hired it has been silent too long.
 */
export async function tjanst(hemlighet: string, satt: Satt, port = PORT, vard = '0.0.0.0', vakt?: Vakt): Promise<Server> {
  if (hemlighet.length < 32) throw new Error('KLIPP_SECRET saknas eller är för kort.');
  const nyckel = Buffer.from(hemlighet);
  const nu = vakt?.nu ?? Date.now;
  let hord = nu(), forstord = false;
  const lage: Lage = {steg: 'installerar', fel: null, logg: [], arbetare: []};
  const logg = (rad: string) => { lage.logg.push(...rad.split(/\r?\n/).filter(Boolean)); lage.logg.splice(0, Math.max(0, lage.logg.length - 60)); };
  let uppdrag: Uppdrag | null = null, mappar: string[] = [];
  void satt.setup(logg).then(() => { lage.steg = 'redo'; logg('Maskinen är redo.'); },
    e => { lage.steg = 'foll'; lage.fel = e instanceof Error ? e.message : String(e); logg(`Föll: ${lage.fel}`); });

  const starta = async (u: Uppdrag) => {
    lage.steg = 'arbetar';
    lage.arbetare = u.arbetare.map((ider, i) => ({nr: i + 1, ider: ider.length, klara: 0, inte: [], kod: null, sist: []}));
    await Promise.all(u.arbetare.map(async (ider, i) => {
      const a = lage.arbetare[i];
      let text = '';
      try {
        const mapp = await satt.arbetskopia(a.nr);
        mappar[i] = path.join(mapp, KLIPP, u.person, u.kamera);
        a.kod = await satt.kor(mapp, [u.person, u.kamera, ...ider, ...(u.variant ? ['--variant', u.variant] : [])], t => {
          text += t;
          const svar = lasUtskrift(text);
          a.klara = svar.klara;
          a.sist = text.split(/\r?\n/).filter(Boolean).slice(-6);
        });
        a.inte = lasUtskrift(text).inte;
        // (a worker that stopped without saying why for its ids: every id not done is said with its last lines)
        if (a.kod !== 0 && !a.inte.length) a.inte = [{id: '*', varfor: `arbetaren slutade med kod ${a.kod}: ${a.sist.join(' / ')}`}];
      } catch (e) {
        a.kod = -1; a.inte = [{id: '*', varfor: `arbetaren gick inte att starta: ${e instanceof Error ? e.message : String(e)}`}];
      }
    }));
    lage.steg = 'klar';
    logg('Alla arbetare är klara.');
  };

  const las = (req: IncomingMessage) => new Promise<string>((klar, fel) => {
    let text = '';
    req.setEncoding('utf8');
    req.on('data', d => { text += d; if (text.length > 1e6) { fel(new Error('för stort')); req.destroy(); } });
    req.on('end', () => klar(text)).on('error', fel);
  });
  const svara = (res: ServerResponse, status: number, data: unknown) => {
    const text = JSON.stringify(data);
    res.writeHead(status, {'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text)}).end(text);
  };
  const server = createServer(async (req, res) => {
    try {
      const fick = Buffer.from(String(req.headers[HEADER] ?? ''));
      if (fick.length !== nyckel.length || !timingSafeEqual(fick, nyckel)) { res.writeHead(403).end(); return; }
      hord = nu();
      const route = (req.url ?? '').split('?')[0];
      if (req.method === 'GET' && route === '/lage') return svara(res, 200, lage);
      if (req.method === 'POST' && route === '/start') {
        let body: unknown;
        try { body = JSON.parse(await las(req)); } catch { return svara(res, 400, {fel: 'ingen JSON'}); }
        if (uppdrag) return svara(res, 409, {fel: 'uppdraget är redan startat'});
        if (lage.steg !== 'redo') return svara(res, 409, {fel: `maskinen är inte redo (${lage.steg})`});
        const u = uppdraget(body);
        if (typeof u === 'string') return svara(res, 400, {fel: u});
        uppdrag = u; mappar = [];
        void starta(u);
        return svara(res, 200, {startat: u.arbetare.length});
      }
      if (req.method === 'GET' && route === '/manifest') return svara(res, 200, (await manifestet(mappar.filter(Boolean))).poster);
      if (req.method === 'POST' && route === '/arkiv') {
        let namn: unknown;
        try { namn = JSON.parse(await las(req))?.namn; } catch { return svara(res, 400, {fel: 'ingen JSON'}); }
        const {poster, var: varFinns} = await manifestet(mappar.filter(Boolean)), per = new Map(poster.map(p => [p.namn, p]));
        if (!Array.isArray(namn) || !namn.length || namn.some(n => typeof n !== 'string' || !per.has(n))) return svara(res, 404, {fel: 'namn är en lista med filer ur manifestet'});
        const valda = (namn as string[]).map(n => per.get(n)!);
        res.writeHead(200, {'Content-Type': 'application/octet-stream', 'Content-Length': valda.reduce((s, p) => s + p.bytes, 0)});
        for (const p of valda.filter(v => v.bytes > 0)) {
          // (exactly the manifest's bytes: a file that grew meanwhile is cut there, and the sum at home says it)
          const strom = createReadStream(path.join(varFinns.get(p.namn)!, p.namn), {start: 0, end: p.bytes - 1});
          for await (const bit of strom) if (!res.write(bit)) await new Promise(r => res.once('drain', r));
        }
        res.end();
        return;
      }
      res.writeHead(404).end();
    } catch (e) {
      if (!res.headersSent) svara(res, 500, {fel: e instanceof Error ? e.message : String(e)}); else res.destroy();
    }
  });
  if (vakt) {
    const klocka = setInterval(() => {
      if (forstord || nu() - hord <= vakt.tystMin * 60000) return;
      forstord = true;
      logg(`Ingen har hörts av på ${vakt.tystMin} min: maskinen förstör sig själv.`);
      vakt.forstor().catch(e => { forstord = false; logg(`Det gick inte: ${e instanceof Error ? e.message : String(e)}`); });
    }, vakt.varje ?? 30000);
    klocka.unref();
    server.on('close', () => clearInterval(klocka));
  }
  await new Promise<void>(klar => server.listen(port, vard, klar));
  return server;
}

// ── The machine's own setup and workers ─────────────────────────────────────────

const ROT = path.resolve(import.meta.dirname, '..'), ARBETE = path.dirname(ROT), VENV = path.join(ARBETE, 'venv');
/** The Python the after-work runs on at home (live-bj/python/.venv): the machine's environment gets the same minor version. */
const PYTHON = '3.13';
/** Runs a program to its end; its lines go to the log. Throws with its last lines when it fails. */
function program(cmd: string, args: string[], rad: (text: string) => void, cwd = ROT, env: NodeJS.ProcessEnv = process.env): Promise<number> {
  return new Promise((klar, fel) => {
    const p = spawn(cmd, args, {cwd, env, stdio: ['ignore', 'pipe', 'pipe']});
    p.stdout.on('data', d => rad(String(d)));
    p.stderr.on('data', d => rad(String(d)));
    p.on('error', fel);
    p.on('close', kod => klar(kod ?? -1));
  });
}
const maste = async (cmd: string, args: string[], logg: (rad: string) => void) => {
  const kod = await program(cmd, args, logg);
  if (kod !== 0) throw new Error(`${cmd} ${args.slice(0, 3).join(' ')} slutade med ${kod}`);
};
/**
 * The Python packages, at the versions the measuring's environment names in the clone (live-bj/python/requirements.txt,
 * opencv as its headless build), so that the after-work runs on the same NumPy and OpenCV as at home; unpinned where it
 * names none.
 */
function pythonPaket(): string[] {
  const fil = path.join(ROT, 'live-bj/python/requirements.txt');
  // (a line without its comment and its environment marker: numpy==2.2.6)
  const rader = (existsSync(fil) ? readFileSync(fil, 'utf8').split(/\r?\n/) : []).map(r => r.split('#')[0].split(';')[0].trim());
  const version = (namn: RegExp) => rader.find(r => namn.test(r))?.replace(namn, '').replace(/\s+/g, '') ?? '';
  const numpy = version(/^numpy(?=\s*[=<>~!]|$)/i), cv = version(/^opencv-python(?:-headless)?(?=\s*[=<>~!]|$)/i);
  return [`numpy${numpy}`, `opencv-python-headless${cv}`];
}
const MASKINEN: Satt = {
  async setup(logg) {
    const env = {...process.env, DEBIAN_FRONTEND: 'noninteractive'};
    logg('apt-get: ffmpeg och python3-pip');
    if (await program('apt-get', ['update', '-qq'], logg, ROT, env) !== 0) throw new Error('apt-get update gick inte');
    if (await program('apt-get', ['install', '-y', '-qq', '--no-install-recommends', 'ffmpeg', 'python3-pip'], logg, ROT, env) !== 0) throw new Error('apt-get install gick inte');
    let kodare = '';
    await program('ffmpeg', ['-hide_banner', '-encoders'], t => { kodare += t; });
    for (const k of ['libx264', 'libvpx-vp9']) if (!new RegExp(`\\s${k}\\s`).test(kodare)) throw new Error(`FFmpeg på maskinen saknar ${k}`);
    // The image's own Python (3.11 in Debian bookworm) is older than the packages ask for: the first real run, 2026-12-02,
    // fell on "No matching distribution found for numpy==2.5.4". The environment therefore gets the Python the measuring's
    // environment has at home (PYTHON), fetched by uv, and the packages into it.
    await maste('python3', ['-m', 'pip', 'install', '--quiet', '--break-system-packages', 'uv'], logg);
    await maste('uv', ['venv', '--python', PYTHON, VENV], logg);
    const paket = pythonPaket();
    logg(`uv pip (Python ${PYTHON}): ${paket.join(' ')}`);
    await maste('uv', ['pip', 'install', '--quiet', '--python', path.join(VENV, 'bin/python'), ...paket], logg);
    await maste(path.join(VENV, 'bin/python'), ['-c', 'import cv2, numpy, sys; print("Python", sys.version.split()[0], "OpenCV", cv2.__version__, "NumPy", numpy.__version__)'], logg);
    await maste(process.execPath, ['--version'], t => logg(`Node ${t.trim()}`));
    await maste('ffmpeg', ['-hide_banner', '-version'], t => logg(t.split('\n')[0]));
  },
  async arbetskopia(nr) {
    const mapp = path.join(ARBETE, `a${nr}`);
    // (a copy left by a container that started again goes first: the job is made from the clone's commit only)
    await rm(mapp, {recursive: true, force: true});
    await program('git', ['worktree', 'prune'], () => {});
    const kod = await program('git', ['worktree', 'add', '--detach', '--force', mapp, 'HEAD'], () => {});
    if (kod !== 0) throw new Error(`git worktree add ${mapp} slutade med ${kod}`);
    return mapp;
  },
  kor(mapp, args, rad) {
    // (two threads per worker for NumPy's and OpenCV's own pools: the workers share the machine's cores)
    const env = {...process.env, PYTHON: path.join(VENV, 'bin/python'), OMP_NUM_THREADS: '2', OPENBLAS_NUM_THREADS: '2', MKL_NUM_THREADS: '2'};
    return program(process.execPath, [path.join(mapp, 'filmen/klipp.ts'), ...args], rad, mapp, env);
  },
};

if (import.meta.main) {
  // (silent for KLIPP_TYST_MIN minutes, 10 unless the order says another: the one that hired the machine asks its state every
  // few seconds while it works and while the files go home, so that long a silence means nobody is there; 30 until
  // 2026-12-03, cut because a dearer machine left standing costs by the minute)
  const tystMin = Number(process.env.KLIPP_TYST_MIN) > 0 ? Number(process.env.KLIPP_TYST_MIN) : 10;
  const server = await tjanst(process.env.KLIPP_SECRET ?? '', MASKINEN, PORT, '0.0.0.0', {tystMin, forstor: () => forstorSig()});
  console.log(`Tjänsten svarar på ${PORT}. Maskinen förstör sig själv efter ${tystMin} min utan kontakt.`);
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}
