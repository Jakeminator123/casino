// The studio as the entry to the whole casino repo (Jakob 2026-11-27: "centralstyra de olika delprojekten ... servrar som
// behövs startas smartare"): the routes of studion/server/server.ts that reach the other folders of the repo.
//   GET  /api/verkstader          the workshops with servers of their own, and whether each answers
//   POST /api/verkstader/<id>     starts that workshop's server if it does not answer yet, and waits until it does
//   GET  /api/matt                every measure, as `node standarden/matt.ts --json` writes them now (the same source as standarden/MATT.md)
//   GET  /api/personer            everyone with pictures in avatar-auto-pipeline/input/, and how far a new dealer of each has come (studion/server/personer.ts)
//   GET  /api/personer/bild       one of a person's three pictures (?person=<mapp>&bild=portratt|helfigur|halvfigur)
// A workshop is started the first time the studio's page for it is opened, as a child of this server, without a window,
// and stopped with it (stopWorkshops). One that already answers (started by its own start file, or by another chat) is
// left alone and never started twice: its server answers /vem with its own name. Nothing here costs money or writes.
import {spawn, type ChildProcess} from 'node:child_process';
import {createReadStream, statSync} from 'node:fs';
import type {IncomingMessage, ServerResponse} from 'node:http';
import path from 'node:path';
import {pipeline} from 'node:stream';
import {persons, pictureFile} from './personer.ts';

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

const started = new Map<string, ChildProcess>();
const address = (w: Workshop) => `http://127.0.0.1:${w.port}${w.page}`;

/** The name the server on the workshop's port answers with, '' when nothing answers. */
async function whoAnswers(w: Workshop): Promise<string> {
  try { const r = await fetch(`http://127.0.0.1:${w.port}/vem`, {signal: AbortSignal.timeout(1200)}); return r.ok ? (await r.text()).trim() : '?'; }
  catch { return ''; }
}

export type WorkshopState = {id: string; name: string; address: string; answers: boolean; ours: boolean; error: string | null};
async function state(w: Workshop, error: string | null = null): Promise<WorkshopState> {
  const who = await whoAnswers(w), child = started.get(w.id);
  const busy = who !== '' && who !== w.who ? `Porten ${w.port} används av något annat än ${w.name.toLowerCase()}.` : null;
  return {id: w.id, name: w.name, address: address(w), answers: who === w.who, ours: !!child && child.exitCode === null, error: error ?? busy};
}

/** Starts the workshop's server unless it answers already, and waits up to 20 seconds for it to answer. */
async function ensure(w: Workshop): Promise<WorkshopState> {
  if (await whoAnswers(w)) return state(w); // it answers already: this workshop, or something else on its port (state says which)
  const running = started.get(w.id);
  if (!running || running.exitCode !== null) {
    // A child of this server, without a window: it stops with the studio (stopWorkshops) and does not keep it running.
    const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', w.script], {cwd: path.join(CASINO, w.dir), stdio: 'ignore', windowsHide: true});
    child.on('error', () => {}); child.unref(); started.set(w.id, child);
  }
  for (let i = 0; i < 80; i++) {
    await new Promise(r => setTimeout(r, 250));
    if (await whoAnswers(w) === w.who) return state(w);
    if (started.get(w.id)?.exitCode !== null) break;
  }
  return state(w, `${w.name} startade inte.`);
}

/** Stops the workshop servers this server started (the others are not its own). */
export function stopWorkshops() {
  for (const child of started.values()) if (child.exitCode === null) child.kill();
  started.clear();
}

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
    if (req.method === 'HEAD') res.end(); else pipeline(createReadStream(file), res, () => {});
    return true;
  }
  return false;
}
