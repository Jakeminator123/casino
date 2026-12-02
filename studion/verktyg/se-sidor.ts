// A look at lab pages in headless Chrome (the root AGENTS.md: one render or headless run at a time): a screenshot of each page in a list, under
// the shared lock for the graphics card and headless Chrome, so that one run at a time loads Jakob's machine. From the
// main agent's se-sidor.mjs and under-las.sh (2026-11-13 to 11-17). One Chrome of its own (its own profile, port 9591,
// checked free first), never Jakob's tab or his logged-in windows: every address is the lab's (127.0.0.1:4319) with
// robot=1, so the page never takes the place of his lab tab (studion/server/flik-sidan.ts). Chrome is closed with Browser.close,
// checked by its profile afterwards and its profile removed; the lock is released only if it is still this run's.
//
// The lock (LOCK, takeLock, pulseLock, releaseLock; dockan/verktyg/titta.ts takes the same one, personen/ny_dealer.py
// a lock of the same name by its own code):
//   - One lock for every worktree of the repo: it lies in the MAIN checkout's slask (lockFor, found through the
//     worktree's .git file), since the graphics card is one however many copies of the repo there are.
//   - The one who holds it gives its pulse as its work goes forward (pulseLock: after each page here). A lock with no
//     pulse for STALE_MS (20 minutes) is taken over, whether its process lives or not: a run that hangs with its process
//     alive (a run of titta.ts did for an hour and a half on 2026-11-30) gives no pulse and does not stop the others,
//     and a run that works for longer than 20 minutes keeps its lock. The pulse is given at steps of the work, never
//     by a timer: a timer goes on in a process that hangs.
//   - A run whose lock was taken over learns it at its next pulse (false) and stops; it never removes another's lock.
// Nothing that saves is pressed by this tool; a list presses only what sets view state. It does not start the lab server.
//
//   node studion/verktyg/se-sidor.ts <lista.json> <utmapp> [--vad "<vad>"] [--vem <namn>] [--minuter <n>] [--port <n>]
//   --port: a lab server of a worktree (node studion/server/server.ts --port 4331) instead of his own on 4319.
//   lista.json: [{name, url (after http://127.0.0.1:4319), wait (ms, default 2500), width, height,
//                 clicks: [{sel, text, wait}], facts: "<js expression>"}]
import {spawn, execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, statSync, unlinkSync, utimesSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {REPO, SLASK} from '../server/slask.ts';

/** The lab looked at: his own, or a worktree's test server (--port, set once before anything is looked at). */
export let LAB = 'http://127.0.0.1:4319';
const LOCK_NAME = 'gpu-och-headless.lock';
/**
 * The checkout every worktree of a repo shares: the main one. A worktree's .git is a file that names its own folder
 * inside the main checkout's .git (gitdir: <main>/.git/worktrees/<name>), whose file commondir leads to that .git (what
 * `git rev-parse --git-common-dir` answers, read here without starting git). The main checkout, and a folder that is no
 * checkout, is itself.
 */
export function mainCheckout(checkout: string): string {
  try {
    const dotGit = path.join(checkout, '.git');
    if (statSync(dotGit).isDirectory()) return checkout;
    const gitDir = path.resolve(checkout, /^gitdir:\s*(.+)$/m.exec(readFileSync(dotGit, 'utf8'))![1].trim());
    const common = path.resolve(gitDir, readFileSync(path.join(gitDir, 'commondir'), 'utf8').trim());
    return path.basename(common) === '.git' ? path.dirname(common) : checkout;
  } catch { return checkout; }
}
/** The lock of a checkout: in the main checkout's slask (slask/studion/), the same file for every worktree; where DEALER_SLASK moves the slask, there. */
export const lockFor = (checkout: string, env: NodeJS.ProcessEnv = process.env) =>
  env.DEALER_SLASK ? path.join(path.resolve(env.DEALER_SLASK), LOCK_NAME) : path.join(mainCheckout(checkout), 'slask', 'studion', LOCK_NAME);
export const LOCK = lockFor(path.resolve(REPO, '..'));
export const STALE_MS = 20 * 60 * 1000; // a lock with no pulse for 20 minutes is taken over: its run died, or hangs
export const PROFILES = path.join(SLASK, 'labbtitt');
const PORT = 9591;

/** Chrome: the file CHROME names, otherwise the one installed for every user or for this user only. */
export function chromePath(env: NodeJS.ProcessEnv = process.env, exists: (file: string) => boolean = existsSync): string {
  if (env.CHROME) { if (exists(env.CHROME)) return env.CHROME; throw Error(`CHROME pekar på en fil som inte finns: ${env.CHROME}`); }
  const tried = ['C:/Program Files/Google/Chrome/Application/chrome.exe', ...(env.LOCALAPPDATA ? [path.join(env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe')] : [])];
  const found = tried.find(exists);
  if (!found) throw Error(`Chrome hittades inte (prövade ${tried.join(' och ')}); sätt CHROME till sökvägen till chrome.exe`);
  return found;
}

export type Click = {sel: string; text?: string; wait?: number};
export type Item = {name: string; url: string; wait?: number; width?: number; height?: number; clicks?: Click[]; facts?: string};

/** Reads and checks a list: safe file names, addresses on the lab only, sizes and waits within reason. */
export function parseList(text: string): Item[] {
  const list = JSON.parse(text);
  if (!Array.isArray(list) || !list.length) throw Error('listan ska vara en lista med minst en sida');
  const names = new Set<string>();
  return list.map((item, i) => {
    const at = `sida ${i + 1}`;
    if (typeof item?.name !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,80}$/i.test(item.name)) throw Error(`${at}: name ska vara ett filnamn (bokstäver, siffror, . _ -)`);
    if (names.has(item.name)) throw Error(`${at}: namnet ${item.name} finns redan`);
    names.add(item.name);
    labUrl(item.url);
    for (const key of ['wait', 'width', 'height'] as const) {
      const v = item[key], [lo, hi] = key === 'wait' ? [0, 60000] : [200, 8000];
      if (v !== undefined && !(Number.isInteger(v) && v >= lo && v <= hi)) throw Error(`${at}: ${key} ska vara ett heltal ${lo}–${hi}`);
    }
    if (item.clicks !== undefined && !(Array.isArray(item.clicks) && item.clicks.every((c: Click) => typeof c?.sel === 'string' && c.sel && (c.text === undefined || typeof c.text === 'string')))) throw Error(`${at}: clicks ska vara [{sel, text}]`);
    if (item.facts !== undefined && typeof item.facts !== 'string') throw Error(`${at}: facts ska vara ett uttryck som text`);
    return item as Item;
  });
}

/** The lab's address for a path in a list, always with robot=1; anything outside the lab is refused. */
export function labUrl(url: unknown): string {
  if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//')) throw Error(`adressen ska börja med / och ligga på labbet: ${String(url)}`);
  const full = new URL(url, LAB);
  if (full.origin !== LAB) throw Error(`adressen lämnar labbet: ${url}`);
  full.searchParams.set('robot', '1');
  return full.href;
}

export type LockState = 'free' | 'stale' | 'held';
/** The lock's state from the time of its last pulse, which is its file's time (undefined: no file). */
export const lockState = (mtimeMs: number | undefined, now: number): LockState => mtimeMs === undefined ? 'free' : now - mtimeMs > STALE_MS ? 'stale' : 'held';
/** The line written in the lock: who, when, what, for how long, and this process. */
export const lockLine = (who: string, what: string, minutes: number, at: Date, pid = process.pid) =>
  `${who} ${at.toISOString().slice(0, 16).replace('T', ' ')}: ${what}, ${minutes} min (labbtitt pid ${pid})`;

type LockIo = {now?: () => number; sleep?: (ms: number) => Promise<void>; maxWaitMs?: number; say?: (line: string) => void};
const mtimeOf = (file: string) => { try { return statSync(file).mtimeMs; } catch { return undefined; } };

/** Takes the lock: waits while another run holds it (at most maxWaitMs, default 20 minutes), takes over one with no
 *  pulse for STALE_MS. Returns false when it was still held at the end, with its line said. */
export async function takeLock(file: string, line: string, io: LockIo = {}): Promise<boolean> {
  const now = io.now ?? Date.now, sleep = io.sleep ?? (ms => new Promise(r => setTimeout(r, ms))), say = io.say ?? console.log;
  const until = now() + (io.maxWaitMs ?? STALE_MS);
  mkdirSync(path.dirname(file), {recursive: true});
  for (let first = true; ; first = false) {
    const state = lockState(mtimeOf(file), now());
    if (state !== 'held') {
      try { writeFileSync(file, line + '\n', {flag: state === 'free' ? 'wx' : 'w'}); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === 'EEXIST') continue; throw error; }
      if (readFileSync(file, 'utf8').trim() === line) { const at = new Date(now()); utimesSync(file, at, at); return true; } // its first pulse
    } else if (now() >= until) { say(`LÅST: ${readFileSync(file, 'utf8').trim()}`); return false; }
    else if (first) say(`väntar på låset: ${readFileSync(file, 'utf8').trim()}`);
    await sleep(5000);
  }
}

/**
 * The holder's pulse, given at a step of its work (a page looked at, a frame taken): the lock counts as held for
 * STALE_MS from it. false when the lock is no longer this run's (it went silent for too long and another run took the
 * lock over, or the file is gone): the run must then stop, since another one may be working.
 */
export function pulseLock(file: string, line: string, now: () => number = Date.now): boolean {
  try { if (readFileSync(file, 'utf8').trim() !== line) return false; const at = new Date(now()); utimesSync(file, at, at); return true; } catch { return false; }
}

/** Removes the lock only if it still holds this run's line. */
export function releaseLock(file: string, line: string): boolean {
  try { if (readFileSync(file, 'utf8').trim() !== line) return false; unlinkSync(file); return true; } catch { return false; }
}

/** Chrome's arguments: headless, its own profile and port, no sound. */
export const chromeArgs = (port: number, profile: string) =>
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--mute-audio', '--window-size=1440,900', 'about:blank'];

// The Chrome processes started with a profile (by its folder in the command line), never by name or port alone. Every
// program here starts without a window of its own (windowsHide): run by an agent without a console, PowerShell and
// taskkill would each flash a black window on his screen.
const withProfile = (profile: string): number[] => {
  const needle = path.basename(profile);
  const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${needle}*' } | ForEach-Object { $_.ProcessId }`], {encoding: 'utf8', windowsHide: true});
  return out.split(/\s+/).filter(Boolean).map(Number);
};

async function look(list: Item[], out: string, say: (line: string) => void, pulse: () => boolean = () => true): Promise<void> {
  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
  try { await fetch(`http://127.0.0.1:${PORT}/json/version`); throw Error(`något svarar redan på port ${PORT}; ingen titt startas`); } catch (error) { if ((error as Error).message.includes('svarar redan')) throw error; }
  try { await fetch(`${LAB}/studio/`); } catch { throw Error('labbservern svarar inte; starta den inte härifrån (node studion/server/server.ts --ensure är huvudagentens)'); }
  const executable = chromePath();
  mkdirSync(PROFILES, {recursive: true});
  const profile = path.join(PROFILES, `profil-${process.pid}-${Date.now()}`);
  const chrome = spawn(executable, chromeArgs(PORT, profile), {stdio: 'ignore', windowsHide: true});
  let ws: WebSocket | undefined;
  try {
    let target: {type: string; webSocketDebuggerUrl: string} | undefined;
    for (let i = 0; i < 60 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t: {type: string}) => t.type === 'page'); } catch {} }
    if (!target) throw Error('Chrome startade inte');
    const page = new WebSocket(target.webSocketDebuggerUrl); ws = page;
    const pending = new Map<number, {resolve: (v: any) => void; reject: (e: Error) => void}>();
    let seq = 0, errors: string[] = [];
    await new Promise((r, j) => { page.onopen = r; page.onerror = j; });
    page.onmessage = e => {
      const m = JSON.parse(String(e.data));
      if (m.id && pending.has(m.id)) { const p = pending.get(m.id)!; pending.delete(m.id); m.error ? p.reject(Error(JSON.stringify(m.error))) : p.resolve(m.result); }
      else if (m.method === 'Runtime.exceptionThrown') errors.push('SIDFEL ' + JSON.stringify(m.params.exceptionDetails).slice(0, 500));
      else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console error ' + m.params.args.map((a: {value?: unknown; description?: string}) => a.value ?? a.description).join(' ').slice(0, 300));
      else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errors.push(`HTTP ${m.params.response.status} ${m.params.response.url}`);
    };
    const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => { const id = ++seq; pending.set(id, {resolve, reject}); page.send(JSON.stringify({id, method, params})); });
    const run = async (expression: string) => { const r = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };
    await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
    mkdirSync(out, {recursive: true});
    for (const item of list) {
      errors = [];
      await send('Emulation.setDeviceMetricsOverride', {width: item.width ?? 1440, height: item.height ?? 900, deviceScaleFactor: 1, mobile: false});
      await send('Page.navigate', {url: labUrl(item.url)});
      for (let i = 0; i < 80; i++) { await sleep(250); if (await run(`document.readyState === 'complete'`).catch(() => false)) break; }
      await sleep(item.wait ?? 2500);
      for (const c of item.clicks ?? []) {
        const how = await run(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(c.sel)})].find(e => ${c.text ? `e.textContent.trim().startsWith(${JSON.stringify(c.text)})` : 'true'}); if (!b) return 'saknas'; b.click(); return 'ok'; })()`);
        say(`${item.name} klick ${c.sel} ${c.text ?? ''} ${how}`);
        await sleep(c.wait ?? 1200);
      }
      const shot = await send('Page.captureScreenshot', {format: 'png'});
      writeFileSync(path.join(out, `${item.name}.png`), Buffer.from(shot.data, 'base64'));
      const where = await run('location.pathname + location.search');
      say(`${item.name} → ${where} ${item.facts ? JSON.stringify(await run(item.facts)) : ''} ${errors.length ? 'FEL: ' + errors.join(' | ') : 'inga fel'}`);
      // A page done is a step of the work: the pulse. A lock that another run has taken over meanwhile stops this one.
      if (!pulse()) throw Error('låset togs över av en annan körning (ingen puls på 20 minuter): titten avbryts');
    }
  } finally {
    try {
      ws?.close();
      const browser = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl;
      const b = new WebSocket(browser); await new Promise((r, j) => { b.onopen = r; b.onerror = j; });
      b.send(JSON.stringify({id: 1, method: 'Browser.close'})); await sleep(1500);
    } catch {}
    for (let i = 0; i < 20 && withProfile(profile).length; i++) await sleep(250);
    for (const pid of withProfile(profile)) try { execFileSync('taskkill', ['/PID', String(pid), '/F'], {windowsHide: true, stdio: 'ignore'}); } catch { /* gone already: what is left is said on the next line */ }
    const left = withProfile(profile);
    say(`chrome stängd (pid ${chrome.pid}); kvar nu: ${left.length ? left.join(' ') : 'inga'}`);
    rmSync(profile, {recursive: true, force: true});
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
  // --port is read before the other flags take their words, so that a bare --port at the end is said, not ignored.
  const portGiven = args.includes('--port'), port = flag('--port');
  const what = flag('--vad') ?? 'ser på labbsidor', who = flag('--vem') ?? 'labbtitt', minutes = Number(flag('--minuter') ?? 3);
  const [listFile, out] = args;
  const say = (line: string) => console.log(line);
  try {
    if (!listFile || !out || args.length !== 2) throw Error('Använd: node studion/verktyg/se-sidor.ts <lista.json> <utmapp> [--vad "<vad>"] [--vem <namn>] [--minuter <n>] [--port <n>]');
    if (portGiven) {
      const n = Number(port);
      if (!port || !/^\d+$/.test(port) || n < 1024 || n > 65535 || n === PORT) throw Error(`--port ska vara labbserverns port, till exempel 4331: ${port ?? 'inget tal'}`);
      LAB = `http://127.0.0.1:${n}`;
    }
    if (!existsSync(listFile)) throw Error(`listan finns inte: ${listFile}`);
    const list = parseList(readFileSync(listFile, 'utf8'));
    const line = lockLine(who, what, minutes, new Date());
    if (!await takeLock(LOCK, line, {say})) process.exitCode = 75;
    else {
      say(`lås taget ${new Date().toTimeString().slice(0, 8)}`);
      try { await look(list, out, say, () => pulseLock(LOCK, line)); }
      finally { say(releaseLock(LOCK, line) ? `lås släppt ${new Date().toTimeString().slice(0, 8)}` : 'låset är inte längre mitt; det lämnas'); }
    }
  } catch (error) { console.error(`[RÖD] ${(error as Error).message}`); process.exitCode = 1; }
}
