// The studio as the entry to the whole casino repo (Jakob 2026-11-27: "centralstyra de olika delprojekten ... servrar som
// behövs startas smartare"): the routes of studion/server/server.ts that reach the other folders of the repo.
//   GET  /api/verkstader          the workshops with servers of their own, and whether each answers
//   POST /api/verkstader/<id>     starts that workshop's server if it does not answer yet, and waits until it does
//   GET  /api/matt                every measure, as `node standarden/matt.ts --json` writes them now (the same source as standarden/MATT.md)
//   GET  /api/personer            everyone with pictures in personen/bilder/, and how far a new dealer of each has come (personen/personer.ts)
//   GET  /api/personer/bild       one of a person's three pictures (?person=<mapp>&bild=portratt|helfigur|halvfigur)
// A workshop is started the first time the studio's page for it is opened, as a child of this server, without a window,
// and stopped with it (stopWorkshops). Only a server of this checkout is used: it answers /vem with its name, the root of
// its checkout and its process (dockan/editor/server.ts), since a studio in a worktree (git worktree) once showed the main
// checkout's doll and could save takes there. One of this checkout's that already answers (started by its own start file,
// or by another chat) is left alone and never started twice. When the workshop's port has another checkout's server, or
// something else, this checkout's is started on a free port of its own, and the studio's page is shown there (the
// address in the state). A child that died, by an exit code or a signal, or that stopped answering, is started anew, and
// two starts at once are one (workshopsOf; studion/tester/casino-routes.test.ts). What a child writes on its error stream
// goes on to the studio's, and a start that fails says why in its words (lastSaid). Nothing here costs money or writes.
import {spawn, type ChildProcess} from 'node:child_process';
import {createReadStream, statSync} from 'node:fs';
import type {IncomingMessage, ServerResponse} from 'node:http';
import {createServer as createNetServer, type AddressInfo} from 'node:net';
import path from 'node:path';
import {pipeline} from 'node:stream';
import {persons, pictureFile} from '../../personen/personer.ts';

/** The casino folder, found from this file's own place (studion/server/): no machine's path. */
export const CASINO = path.resolve(import.meta.dirname, '../..');

export type Workshop = {
  id: string;
  /** The workshop's name in the studio. */
  name: string;
  /** Its folder in casino, its server script in that folder and the port and page the script serves. */
  dir: string; script: string; port: number; page: string;
  /** What the server answers on /vem: how a running server is known to be this one. */
  who: string;
};

export const WORKSHOPS: readonly Workshop[] = [
  {id: 'editorn', name: 'Dockans editor', dir: 'dockan', script: 'editor/server.ts', port: 4320, page: '/dockan/editor/', who: 'dockans editor'},
];

export type WorkshopState = {id: string; name: string; address: string; answers: boolean; ours: boolean; error: string | null};
/** What a server says on /vem: its name, the root of its checkout and its process (null where it says only its name). */
export type Answer = {who: string; root: string | null; pid: number | null};
/** The answer read: JSON from the editor of today, the name alone as text from an older one. */
export function readAnswer(text: string): Answer {
  try { const j = JSON.parse(text) as {vem?: unknown; rot?: unknown; pid?: unknown}; if (j && typeof j.vem === 'string') return {who: j.vem, root: typeof j.rot === 'string' ? j.rot : null, pid: Number.isInteger(j.pid) ? j.pid as number : null}; }
  catch { /* not JSON: an older editor, or something else */ }
  return {who: text.trim(), root: null, pid: null};
}
/** What a server on a port answers on /vem, or null when nothing answers. */
export async function askPort(port: number): Promise<Answer | null> {
  try { const r = await fetch(`http://127.0.0.1:${port}/vem`, {signal: AbortSignal.timeout(1200)}); return r.ok ? readAnswer(await r.text()) : {who: '?', root: null, pid: null}; }
  catch { return null; }
}
/** What the workshops need from the world, given in by a test: this checkout, who answers on a port, how a server is started, and how long to wait. */
export type Io = {root: string; ask(port: number): Promise<Answer | null>; start(w: Workshop, port: number): ChildProcess; freePort(): Promise<number>; wait(ms: number): Promise<void>; tries: number};

/**
 * What a child writes on its error stream, as a start reads it: `last()` is the line that says why, the last error message
 * of its last lines (an uncaught error's, not a line of its stack or Node's own footer) or else the last line it wrote (the
 * line the editor writes before it stops), and `done` settles when the stream has ended. Nothing for a child whose error
 * stream is not read (stdio 'ignore').
 */
export function lastSaid(child: ChildProcess): {last(): string; done: Promise<void>} {
  const err = child.stderr; if (!err) return {last: () => '', done: Promise.resolve()};
  let said = ''; err.on('data', (b: Buffer) => { said = (said + b.toString('utf8')).slice(-4000); });
  const done = new Promise<void>(ok => { err.once('end', () => ok()); err.once('close', () => ok()); err.once('error', () => ok()); });
  return {done, last: () => { const lines = said.split(/\r?\n/).map(x => x.trim()).filter(x => x && !/^at |^Node\.js v\d|^[\^{}[\]]+$/.test(x)).slice(-12);
    return lines.findLast(x => /^[A-Za-z]*Error\b/.test(x)) ?? lines.at(-1) ?? ''; }};
}

/** The same checkout, whatever case the shell wrote the drive letter in (as studion/server/server.ts sameRoot). */
export const sameRoot = (a: string | null | undefined, b: string) => !!a && (process.platform === 'win32' ? path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase() : path.resolve(a) === path.resolve(b));

/**
 * The workshops' servers as one studio starts and stops them. Only a server of this checkout (`io.root`) is used; one it
 * started itself is known by its process too. A child is forgotten the moment it exits, by an exit code or a signal (a
 * process killed by a signal keeps exitCode null), and a child that lives but does not answer is ended: either way the next
 * start begins anew. One start at a time per workshop: a second asks the first and gets its answer.
 */
export function workshopsOf(io: Io) {
  type Own = {child: ChildProcess; port: number};
  const own = new Map<string, Own>(), pending = new Map<string, Promise<WorkshopState>>();
  let stopped = false;
  const address = (w: Workshop, port: number) => `http://127.0.0.1:${port}${w.page}`;
  /** A server of this checkout for the workshop: its name and its checkout's root, and with `pid` that very process. */
  const isOurs = (a: Answer | null, w: Workshop, pid?: number) => !!a && a.who === w.who && sameRoot(a.root, io.root) && (pid === undefined || a.pid === pid);
  const named = (w: Workshop) => w.name.toLowerCase();
  const busy = (w: Workshop, a: Answer) => a.who !== w.who ? `Porten ${w.port} används av något annat än ${named(w)}`
    : a.root ? `Porten ${w.port} har ${named(w)} ur en annan kopia av repot (${a.root})` : `Porten ${w.port} har ${named(w)} i en äldre version, som inte säger vilken kopia av repot den hör till`;
  /** Ends a child of ours: it is forgotten at once, and killed if it still lives. */
  const end = (w: Workshop, o: Own) => { if (own.get(w.id) === o) own.delete(w.id); if (o.child.exitCode === null && o.child.signalCode === null) o.child.kill(); };

  /** Whether the workshop's server of this checkout answers, and where: its own child's port, or the workshop's port. */
  async function state(w: Workshop, error: string | null = null): Promise<WorkshopState> {
    const o = own.get(w.id), at = (port: number, ours: boolean) => ({id: w.id, name: w.name, address: address(w, port), answers: true, ours, error});
    if (o && isOurs(await io.ask(o.port), w, o.child.pid)) return at(o.port, true);
    const a = await io.ask(w.port);
    if (isOurs(a, w)) return at(w.port, false);
    return {id: w.id, name: w.name, address: address(w, o?.port ?? w.port), answers: false, ours: !!o, error: error ?? (a ? `${busy(w, a)}: den här kopians startas på en egen port när sidan öppnas.` : null)};
  }

  /** Starts the workshop's server unless this checkout's answers already, and waits up to tries × 250 ms for it to answer. */
  function ensure(w: Workshop): Promise<WorkshopState> {
    const running = pending.get(w.id); if (running) return running;
    const p = ensureNow(w).finally(() => pending.delete(w.id)); pending.set(w.id, p); return p;
  }
  async function ensureNow(w: Workshop): Promise<WorkshopState> {
    if (stopped) return state(w, `${w.name} startas inte: studion stängs.`);
    const o = own.get(w.id);
    if (o) {
      if (isOurs(await io.ask(o.port), w, o.child.pid)) return state(w);
      end(w, o); // (ours, and alive, but it does not answer: it hangs; a new one is started)
    }
    const a = await io.ask(w.port);
    if (isOurs(a, w)) return state(w); // (this checkout's, started by its own start file or by another chat)
    // The workshop's port has another checkout's server, or something else: this checkout's gets a free port of its own.
    let port = a ? await io.freePort() : w.port, svar = await startOn(w, port);
    if (!svar.ok && svar.early && port === w.port) {
      // (it ended at once on the workshop's port: this checkout's started there at the same moment, or the port is held by a
      // process that does not answer, and then a free one is taken)
      if (isOurs(await io.ask(w.port), w)) return state(w);
      svar = await startOn(w, port = await io.freePort());
    }
    return state(w, svar.ok ? null : svar.error);
  }
  /** Starts the server on the port and waits for it to answer as this checkout's and as the process started. */
  async function startOn(w: Workshop, port: number): Promise<{ok: true} | {ok: false; early: boolean; error: string}> {
    if (stopped) return {ok: false, early: false, error: `${w.name} startas inte: studion stängs.`};
    let failed: string | null = null;
    const child = io.start(w, port), o: Own = {child, port}, said = lastSaid(child);
    own.set(w.id, o);
    const forget = () => { if (own.get(w.id) === o) own.delete(w.id); };
    // (an exit by code or by signal, and a start that failed: none is passed over in silence; the listener stays, since an
    // 'error' with none to hear it, as a kill that fails later, would bring the studio down)
    child.once('exit', forget); child.on('error', e => { failed = e.message; forget(); });
    const why = (line: string) => line ? `: ${line}` : '';
    for (let i = 0; i < io.tries; i++) {
      await io.wait(250);
      if (own.get(w.id) !== o) {
        // (what it wrote last reaches the studio after its exit: its error stream is waited for, a moment at most)
        await Promise.race([said.done, io.wait(1000)]);
        return {ok: false, early: true, error: `${w.name} startade inte: ${failed ?? `den slutade genast (${child.exitCode !== null ? `kod ${child.exitCode}` : `signal ${child.signalCode}`})${why(said.last())}`}.`};
      }
      if (isOurs(await io.ask(port), w, child.pid)) return {ok: true};
    }
    end(w, o);
    return {ok: false, early: false, error: `${w.name} startade inte: den svarade inte på ${Math.round(io.tries / 4)} sekunder${said.last() ? ` (den skrev sist: ${said.last()})` : ''}.`};
  }

  /** Stops the workshop servers this server started (the others are not its own), and starts none after that. */
  function stop() {
    stopped = true;
    for (const [id, o] of [...own]) { own.delete(id); if (o.child.exitCode === null && o.child.signalCode === null) o.child.kill(); }
  }
  return {state, ensure, stop};
}

/** A free port of this computer, as the system hands one out. */
export const freePort = () => new Promise<number>((ok, fail) => { const s = createNetServer(); s.unref(); s.on('error', fail); s.listen(0, '127.0.0.1', () => { const {port} = s.address() as AddressInfo; s.close(() => ok(port)); }); });
/**
 * Starts a workshop's server of the checkout `root` on the port, as a child of this server without a window: it stops with
 * the studio (stopWorkshops) and does not keep it running. What it writes on its error stream goes on to the studio's,
 * and is read by the start (lastSaid), so that a start that fails says why.
 */
export const startWorkshop = (w: Workshop, port: number, root = CASINO): ChildProcess => {
  const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', w.script, '--port', String(port)], {cwd: path.join(root, w.dir), stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true});
  child.stderr?.on('data', (b: Buffer) => process.stderr.write(b)); (child.stderr as unknown as {unref?: () => void} | null)?.unref?.(); child.unref(); return child;
};
/** The studio's own: the workshops of this checkout, started as children of this server without a window. */
const workshops = workshopsOf({root: CASINO, ask: askPort, freePort, wait: ms => new Promise(r => setTimeout(r, ms)), tries: 80,
  // (a child of this server, without a window: it stops with the studio, stopWorkshops, and does not keep it running)
  start: (w, port) => startWorkshop(w, port)});
const state = workshops.state, ensure = workshops.ensure;
/** Stops the workshop servers this server started (the others are not its own). */
export const stopWorkshops = () => workshops.stop();

/** `node standarden/matt.ts --json` from the casino root: the measures as the code has them right now. */
function measures(): Promise<{status: number; body: string}> {
  return new Promise(done => {
    const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'standarden/matt.ts', '--json'], {cwd: CASINO, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
    const out: Buffer[] = []; let err = '';
    const timer = setTimeout(() => child.kill(), 60_000);
    child.stdout.on('data', (b: Buffer) => out.push(b)); child.stderr.on('data', (b: Buffer) => { err += b.toString('utf8'); });
    child.on('error', e => { clearTimeout(timer); done({status: 500, body: JSON.stringify({error: e.message})}); });
    // The last line only: the JSON is one line, and nothing a module says on the way can spoil it.
    child.on('exit', code => { clearTimeout(timer); done(code === 0 ? {status: 200, body: Buffer.concat(out).toString('utf8').trim().split('\n').pop() ?? '{}'} : {status: 500, body: JSON.stringify({error: err.trim().split('\n').slice(-3).join(' ') || `matt.ts slutade med kod ${code}`})}); });
  });
}

const json = (res: ServerResponse, status: number, body: unknown) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'}).end(typeof body === 'string' ? body : JSON.stringify(body)); };
const PICTURE_TYPES: Record<string, string> = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'};

/** The casino routes; true when the address was one of them. */
export async function handleCasino(req: IncomingMessage, res: ServerResponse, url: URL, origin: string): Promise<boolean> {
  if (url.pathname === '/api/verkstader') {
    if (req.method !== 'GET') { res.writeHead(405).end(); return true; }
    json(res, 200, {workshops: await Promise.all(WORKSHOPS.map(w => state(w)))}); return true;
  }
  if (url.pathname.startsWith('/api/verkstader/')) {
    const w = WORKSHOPS.find(x => x.id === url.pathname.slice('/api/verkstader/'.length));
    if (!w) { json(res, 404, {error: 'Den verkstaden finns inte.'}); return true; }
    if (req.method === 'GET') { json(res, 200, await state(w)); return true; }
    if (req.method !== 'POST') { res.writeHead(405).end(); return true; }
    if (req.headers.origin !== origin) { json(res, 403, {error: 'Starta från studion på datorn.'}); return true; }
    json(res, 200, await ensure(w)); return true;
  }
  if (url.pathname === '/api/matt') {
    if (req.method !== 'GET') { res.writeHead(405).end(); return true; }
    const r = await measures(); json(res, r.status, r.body); return true;
  }
  if (url.pathname === '/api/personer') {
    if (req.method !== 'GET') { res.writeHead(405).end(); return true; }
    try { json(res, 200, {persons: persons(CASINO)}); } catch (e) { json(res, 500, {error: (e as Error).message}); }
    return true;
  }
  if (url.pathname === '/api/personer/bild') {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return true; }
    const file = pictureFile(CASINO, url.searchParams.get('person') ?? '', url.searchParams.get('bild') ?? '');
    if (!file) { json(res, 404, {error: 'Bilden finns inte på den här datorn.'}); return true; }
    res.writeHead(200, {'Content-Type': PICTURE_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': statSync(file).size, 'Cache-Control': 'no-cache'});
    // (a read error halfway cuts the answer and is said; a page that goes away before the end is no error)
    if (req.method === 'HEAD') res.end(); else pipeline(createReadStream(file), res, e => { if (e && e.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error(`${path.basename(file)} could not be read out: ${e.message}`); });
    return true;
  }
  return false;
}
