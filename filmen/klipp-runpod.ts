// The clips' heavy work on a hired machine at RunPod (Jakob 2026-12-02: "Kan vi inte starta en runpod som kan jobba med
// allt det gpu-tunga?"): what filmen/klipp.ts does here, one clip at a time (the cut, the row's own after-work, the
// variant: utskuren alone is about two seconds a frame on this laptop), done by several workers at once on a hired
// machine with processor cores, and brought home into filmen/klipp/<person>/<kamera>/.
//
//   node filmen/klipp-runpod.ts kor <person> <kamera> [id …] [--variant <namn>] [--arbetare 8] [--commit <hash>]
//        [--hogst-per-timme 0.60] [--minuter 240] [--tak 3] [--torr]      without id: every clip row of the register;
//                                  --torr: everything but the hiring, and what would be sent and what it would cost at most
//   node filmen/klipp-runpod.ts lage <körning>             what the machine is doing (free: asks the machine's own service)
//   node filmen/klipp-runpod.ts hamta <körning> [--nu]     for a kor that stopped: brings home what is finished, moves it
//                                  in and destroys the machine (--nu: also while the workers are still at it)
//   node filmen/klipp-runpod.ts stang <körning>            destroys the run's machine if it is still there, and closes it
// <körning> is the run's folder in slask/filmen/ (kor names it: klipp-<person>-<kamera>-<date>-<time>). It keeps the
// run's ledger, korning.json (what was asked, the machine and the run's secret, which only reaches the machine's service
// while the machine lives), manifest.json, the files brought home (hem/) until they are moved in, and rapport.json.
//
// What leaves this computer (held by filmen/tester/klipp-runpod.test.ts): a little text, never a file. The machine
// clones the public repo (github.com/Jakeminator123/casino, origin as https) at the commit the run names and reads the
// code, the register and the paid originals from its own clone. RunPod gets the machine's order: its name, the image,
// the processor or card, the disk, the port, the start command (BOOT, a constant here) and four values in its
// environment: KLIPP_REPO, KLIPP_COMMIT, KLIPP_SECRET and KLIPP_LEVER_S (how many seconds it may live). The machine's service gets the job ({person, kamera, variant,
// arbetare: [[id …] …]}), the questions for its state and the names of the files it is to send home. Nothing here reads a
// file to send it. The commit must be one GitHub has (an ancestor of origin/main after git fetch); the machine's service
// (filmen/klipp-runpod-maskin.ts) must be the same here as in the commit, or the two would not speak the same language;
// and where the files the clips are made of (the import closure of klipp.ts and its tools, filmen/efterarbete/, the
// register and its originals) differ here from the commit, it is said in words before anything is hired: the machine
// makes the clips with the commit's, and a clip whose key does not fit the register here is not moved in.
//
// The machine (RunPod's REST API v2, https://docs.runpod.io/api-reference-v2/, and https://www.runpod.io/pricing, read
// 2026-12-02): a pod is either a GPU pod or a CPU pod ("exactly one of gpu or cpu"). GET /v2/catalog/cpus?include=
// AVAILABILITY&product=POD&vcpuCount=16 lists the processor flavors (id, vcpu.min and .max, ramGbPerVcpu,
// maxContainerDiskGbPerVcpu, price.securePerVcpu, availability); a CPU pod is {cpu: {id, vcpuCount}}, the vCPU count a
// power of two, priced securePerVcpu times the count, on the secure cloud (the docs' example: cpu3c at 0.04 USD a vCPU
// and hour, which would make 16 vCPU 0.64 USD). The job needs cores, not a card: the cheapest CPU flavor with VCPU vCPUs,
// MIN_RAM_GB and DISK_GB, under the hourly cap, comes first; failing that, the cheapest card pod with at least VCPU vCPUs
// (GET /v2/catalog/gpus with minVcpuCountPerGpu and minRamPerGpu; the price page lists an RTX 3090 with 16 vCPUs and
// 125 GB at 0.50 USD an hour on the secure cloud, from 0.22 on the community cloud, billed per second). The container
// disk costs 0.10 USD a GB and month while it runs (/pods/pricing), counted into the price an hour. The prices are read
// from the catalog at the order, never from here.
//
// On the machine (BOOT, then filmen/klipp-runpod-maskin.ts): the public image node:24-bookworm (Node 24 and git), the
// clone at the commit, FFmpeg with libx264 and libvpx-vp9 and home's Python (3.13, fetched by uv: the image's own is too old) with NumPy and OpenCV (headless) at the versions
// the clone's live-bj/python/requirements.txt names, then one worker per list: node filmen/klipp.ts <person> <kamera>
// <ids> [--variant <namn>] in its own working copy (git worktree). The ids are split so that all clips of one original go
// to the same worker (the Python tools keep their work per original in the checkout's .runtime/), the largest originals
// first to the worker with the fewest frames.
//
// Home: when the workers are done, or when the time is short (RESERV_MIN before the deadline), the finished files (each
// clip file with its key) come home as one stream with a manifest (name, bytes, sha256) into the run's folder; each file
// is checked against the manifest as it arrives, and one that does not match is fetched again. Then each clip file and
// its key are moved into filmen/klipp/<person>/<kamera>/ under the lock klipp.ts makes clips under: only a pair whose
// sums match the manifest and whose key fits the register here (klipp.ts duger, the steps at klipp.ts's versions), and
// never over a file whose key already says the same. Then the machine is destroyed and closed in the ledgers. A download
// that still fails leaves the machine only until it is destroyed (at once by kor, at its deadline by the guard), and the
// report says what is missing.
//
// Money (filmen/runpod.ts, shared with live-bj/verktyg/sam_runpod.ts): at most --hogst-per-timme (0.60) USD an hour,
// and for all runs of the run folder together --minuter (240) of machine time and --tak (3) USD; the day's cap of the
// computer's ledger (50 USD in 24 hours) and one machine at a time, whichever tool hired it. The machine is destroyed at
// its deadline by the run, by the guard process beside it, and when anything fails. And by itself, so that it does not
// hang on this computer being awake: a clock in its start command destroys it two minutes after the deadline (BOOT), and
// its service destroys it when nobody has asked it anything for 10 minutes (klipp-runpod-maskin.ts Vakt), both with the
// id and the key of its own that RunPod gives every pod. Hiring is paid: AGENTS.md rule 1 says when an agent may, and
// Jakob's switch says whether at all (filmen/fullmakt.json, runpod: enabled false hires nothing, and maxPerHour is the
// most --hogst-per-timme may say; filmen/runpod.ts mandateOf).
import {closeSync, copyFileSync, createReadStream, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, unlinkSync, writeSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash, randomBytes} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {EFTERARBETEN, KLIPP, duger, filnamn, nyckel, type Nyckel} from './klipp.ts';
import {FIL, HEADER, ID, NAMN, PORT, type Lage, type Post, type Uppdrag} from './klipp-runpod-maskin.ts';
import {ledgerHome} from './liggare.ts';
import {Halt, DAY_USD, afterwards, api, balance, book, brief, closer, deadlineFor, hide, pods, remember, say, stang as stangUt, startGuard, terminate, timing, order, type Entry, type Left} from './runpod.ts';
import {registretsFil} from '../lagret/filmregister.ts';
import {StoreError, readTextOrNull, replaceFileSync, textOrNull, withLock} from '../lagret/write-lock.ts';

const SELF = fileURLToPath(import.meta.url), CASINO = path.resolve(path.dirname(SELF), '..');
/** The machines this tool names, and the account's machines of every tool here: none of them may be up when one is hired. */
const NAME = 'casino-klipp', OURS = [NAME, 'casino-sam-prov'];
/** The machine's service, which must be the same here as in the commit. */
const MASKIN = 'filmen/klipp-runpod-maskin.ts';
const IMAGE = 'node:24-bookworm';
/** The machine: vCPUs (a power of two, as a CPU pod asks), the least RAM and the container disk. */
const VCPU = 16, MIN_RAM_GB = 32, DISK_GB = 60;
/** The container disk's price an hour while it runs: 0.10 USD a GB and month (RunPod's /pods/pricing), a month 730 hours. */
const DISK_USD_PER_HOUR = DISK_GB * 0.10 / 730;
/**
 * The pod's start command: first a clock of the machine's own, then the clone at the commit and the machine's service from
 * it. Nothing of this computer's in it. The clock destroys the pod when its time is out (KLIPP_LEVER_S seconds, the same
 * limit the run and the guard here hold, two minutes later), with what RunPod gives every pod about itself (its id and a
 * key that reaches only that pod): the shutdown then hangs neither on this computer being awake nor on the service
 * having started (Jakob 2026-12-03). Four hours when the order names no time.
 */
export const BOOT = [
  'set -eu',
  '( sleep "${KLIPP_LEVER_S:-14400}"; curl -fsS -m 60 -X DELETE "https://api.runpod.io/v2/pods/$RUNPOD_POD_ID" -H "Authorization: Bearer $RUNPOD_API_KEY" ) >/dev/null 2>&1 &',
  'mkdir -p /work && cd /work && rm -rf repo && git init -q repo && cd repo',
  'git remote add origin "$KLIPP_REPO"',
  'git fetch -q --depth 1 origin "$KLIPP_COMMIT" || git fetch -q --filter=blob:none origin',
  'git -c advice.detachedHead=false checkout -q --detach "$KLIPP_COMMIT"',
  'exec node filmen/klipp-runpod-maskin.ts',
].join('\n');
// Estimates, not measured yet (the first run measures them): the chain for one frame on one worker (the cut, tom-slask,
// utan-liggande-kort and utskuren, which is about 2 s a frame on this laptop), each original's first decoding, the
// machine's start and setup, and the way home.
const S_RUTA = 3, S_ORIGINAL = 60, UPP_MIN = 10, HEM_MIN = 5;
/** Minutes before the deadline when the workers are left and what is finished comes home. */
const RESERV_MIN = 15;
/** The machine up (RUNNING), and its service set up (redo), counted from the order. */
const UPP_GRANS_MIN = 20, REDO_GRANS_MIN = 40;

/** git, as the run asks it: what GitHub has (origin after a fetch), and what differs here from a commit. */
export type Git = {fetch(): void; commit(ref: string): string | null; onGitHub(sha: string): boolean; changed(sha: string, paths: string[]): string[]; url(): string};
/** For a test: git, the guard, the clock and the pause between questions to the machine. */
export type Deps = {git?: Git; guard?: (out: string, id: string, deadline: number) => void; now?: () => number; poll?: number};
/** What korning.json keeps: what was asked, of which commit, the machine, its secret and its deadline. */
export type Korning = {person: string; kamera: string; variant: string | null; commit: string; arbetare: string[][]; maskin: string; hemlighet: string; deadline: number; skapad: string};
/** The run's report: what came home, what was moved in, what was there already, and what did not go and why. */
export type Rapport = {hemma: number; manifest: number; in: string[]; fanns: string[]; inte: {fil: string; varfor: string}[]; gickInte: {id: string; varfor: string}[]};

type Rad = {slag: string; id: string; original?: string; rutor?: [number, number]; fps?: number; sha256?: string};

function options(argv: string[]) {
  const named: Record<string, string> = {}, plain: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--torr' || argv[i] === '--nu') named[argv[i].slice(2)] = 'ja';
    else if (argv[i].startsWith('--')) named[argv[i].slice(2)] = argv[++i];
    else plain.push(argv[i]);
  }
  return {named, plain};
}
const minutes = (ms: number) => `${(ms / 60000).toFixed(1)} min`;
const klockan = (ms: number) => new Date(ms).toLocaleTimeString('sv-SE', {hour: '2-digit', minute: '2-digit'});
const round = (x: number, d = 4) => Math.round(x * 10 ** d) / 10 ** d;

/** The register's rows by id (the register here), or a refusal in words. */
function registret(root: string, person: string, kamera: string): Map<string, Rad> {
  const fil = registretsFil(person, kamera), text = textOrNull(path.join(root, fil));
  if (text === null) throw new Halt(`Det finns inget filmregister för ${person} från ${kamera} (${fil}).`);
  let j: {rader?: Rad[]};
  try { j = JSON.parse(text); } catch { throw new Halt(`${fil} är inte giltig JSON.`); }
  return new Map((j.rader ?? []).filter(r => r && typeof r.id === 'string').map(r => [r.id, r]));
}

/** The real git of the checkout at root. */
export function gitHar(root: string): Git {
  const git = (...args: string[]) => execFileSync('git', args, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout: 180000});
  const rader = (t: string) => t.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  return {
    fetch() {
      try { git('fetch', '--quiet', 'origin'); }
      catch (e) { throw new Halt(`git fetch origin gick inte (${String((e as {stderr?: string}).stderr || (e as Error).message).trim().split('\n').at(-1)}): utan den går det inte att se vad GitHub har.`); }
    },
    commit(ref) { try { return git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`).trim(); } catch { return null; } },
    onGitHub(sha) { try { git('merge-base', '--is-ancestor', sha, 'origin/main'); return true; } catch { return false; } },
    changed(sha, paths) { return [...new Set([...rader(git('diff', '--name-only', sha, '--', ...paths)), ...rader(git('ls-files', '--others', '--exclude-standard', '--', ...paths))])].sort(); },
    url() { return git('remote', 'get-url', 'origin').trim(); },
  };
}

/** origin as an address anyone can clone from: https://github.com/<owner>/<repo>.git, or null where origin is not on GitHub. */
export function githubUrl(origin: string): string | null {
  const m = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/.exec(origin.trim());
  return m ? `https://github.com/${m[1]}/${m[2]}.git` : null;
}

/**
 * What the clips are made of, from the repo root: the import closure of klipp.ts and of the after-work's tools that
 * Node runs (lagg-pa-bord.ts, and kortplatser-i-bilden.ts that utan-liggande-kort.py asks), all of filmen/efterarbete/
 * (the Python tools and the plates), the register and its originals.
 */
export function beroenden(root: string, person: string, kamera: string): string[] {
  const sett = new Set<string>(), stack = ['filmen/klipp.ts', 'filmen/efterarbete/lagg-pa-bord.ts', 'filmen/efterarbete/kortplatser-i-bilden.ts'];
  while (stack.length) {
    const rel = stack.pop()!;
    if (sett.has(rel)) continue;
    sett.add(rel);
    const text = textOrNull(path.join(root, rel));
    if (text === null) continue;
    for (const m of text.matchAll(/^\s*(?:import|export)\s+(?!type\s)[^'"]*?\bfrom\s+['"](\.{1,2}\/[^'"]+)['"]/gm)) stack.push(path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1])));
  }
  const register = registretsFil(person, kamera);
  return [...sett, 'filmen/efterarbete/', register, `${path.posix.dirname(register)}/${kamera}/`].sort();
}

/** The ids split between n workers: all clips of one original with one worker, the largest originals first to the worker with the fewest frames. */
export function dela(ider: string[], rader: Map<string, Rad>, n: number): {ider: string[]; rutor: number; original: string[]}[] {
  const grupper = new Map<string, {ider: string[]; rutor: number}>();
  for (const id of ider) {
    const r = rader.get(id)!, g = grupper.get(r.original!) ?? {ider: [], rutor: 0};
    g.ider.push(id); g.rutor += r.rutor![1] - r.rutor![0] + 1; grupper.set(r.original!, g);
  }
  const arbetare = Array.from({length: Math.min(n, grupper.size)}, () => ({ider: [] as string[], rutor: 0, original: [] as string[]}));
  for (const [org, g] of [...grupper].sort((a, b) => b[1].rutor - a[1].rutor || a[0].localeCompare(b[0]))) {
    const a = arbetare.reduce((m, x) => x.rutor < m.rutor ? x : m);
    a.ider.push(...g.ider); a.rutor += g.rutor; a.original.push(org);
  }
  const plats = new Map(ider.map((id, i) => [id, i]));
  for (const a of arbetare) a.ider.sort((x, y) => plats.get(x)! - plats.get(y)!);
  return arbetare;
}

// ── The machine at RunPod ─────────────────────────────────────────────────────────

/** A machine that can be ordered: its line, what the ledger calls it, its cloud, its price an hour with the disk, and the order's compute fields. */
type Val = {label: string; vad: string; cloud: string; pris: number; compute: Record<string, unknown>};
/**
 * The machines that can do the job, in the order they are tried: the processor flavors with VCPU vCPUs, MIN_RAM_GB and
 * room for DISK_GB, cheapest first; then the card pods with at least VCPU vCPUs and MIN_RAM_GB, cheapest first. Each
 * under the hourly cap, and with the job's estimated minutes within what is left of the caps at its price.
 */
async function maskinerna(perHourMax: number, left: Left, skattat: number): Promise<{val: Val[]; over: Val[]}> {
  const cpu: Val[] = [], gpu: Val[] = [];
  const c = await api('GET', `/catalog/cpus?include=AVAILABILITY&product=POD&vcpuCount=${VCPU}`);
  if (!c.ok) say(`  processorerna: ${c.status} ${c.text}`);
  for (const x of c.json?.cpus ?? []) {
    const pris = round(Number(x.price?.securePerVcpu) * VCPU + DISK_USD_PER_HOUR);
    if (x.vcpu?.min <= VCPU && VCPU <= x.vcpu?.max && x.availability && x.availability !== 'NONE' && x.ramGbPerVcpu * VCPU >= MIN_RAM_GB && x.maxContainerDiskGbPerVcpu * VCPU >= DISK_GB && pris > 0)
      cpu.push({label: `${x.id} ${VCPU} vCPU ${round(x.ramGbPerVcpu * VCPU, 0)} GB (SECURE, ${x.availability})`, vad: `${x.id} ${VCPU} vCPU`, cloud: 'SECURE', pris, compute: {cpu: {id: x.id, vcpuCount: VCPU}, cloud: 'SECURE'}});
  }
  for (const cloud of ['COMMUNITY', 'SECURE']) {
    const g = await api('GET', `/catalog/gpus?include=AVAILABILITY&product=POD&cloud=${cloud}&minVcpuCountPerGpu=${VCPU}&minRamPerGpu=${MIN_RAM_GB}`);
    if (!g.ok) { say(`  korten i ${cloud}: ${g.status} ${g.text}`); continue; }
    for (const x of g.json?.gpus ?? []) {
      const p = Number(x.price?.[cloud.toLowerCase()]);
      if (x.availability && x.availability !== 'NONE' && p > 0)
        gpu.push({label: `${x.id} med minst ${VCPU} vCPU (${cloud}, ${x.availability})`, vad: `${x.id}, minst ${VCPU} vCPU`, cloud, pris: round(p + DISK_USD_PER_HOUR), compute: {gpu: {id: x.id, count: 1, minVcpuCountPerGpu: VCPU, minRamPerGpu: MIN_RAM_GB}, cloud}});
    }
  }
  const billigast = (a: Val, b: Val) => a.pris - b.pris;
  const ryms = (v: Val) => v.pris <= perHourMax && skattat <= Math.min(left.leftMin, left.leftUsd / v.pris * 60) - 2;
  return {val: [...cpu.filter(ryms).sort(billigast), ...gpu.filter(ryms).sort(billigast)], over: [...cpu, ...gpu].filter(v => !ryms(v)).sort(billigast)};
}

/** The machine's own service, through RunPod's proxy, with the run's secret. */
type Maskinen = {json<T = any>(method: string, route: string, body?: unknown): Promise<{status: number; data: T}>; raw(method: string, route: string, body: unknown, ms: number): Promise<Response>};
function maskinen(id: string, hemlighet: string): Maskinen {
  const base = `https://${id}-${PORT}.proxy.runpod.net`;
  const raw = (method: string, route: string, body: unknown, ms: number) => fetch(base + route, {method, headers: {[HEADER]: hemlighet, 'Content-Type': 'application/json'},
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(Math.max(1000, ms))});
  return {
    raw,
    async json(method, route, body) {
      const r = await raw(method, route, body, 90000), text = await r.text();
      let data: any = null;
      try { data = text ? JSON.parse(text) : null; } catch { /* the proxy's own page while the service is not up */ }
      return {status: r.status, data};
    },
  };
}

// ── Home ─────────────────────────────────────────────────────────────────────

const sha256 = (fil: string) => new Promise<string>((klar, fel) => {
  const h = createHash('sha256');
  createReadStream(fil).on('data', d => h.update(d)).on('error', fel).on('end', () => klar(h.digest('hex')));
});
/** A manifest as the machine gave it: each post a file name by FIL, its bytes and its sha256, no name twice; else a refusal. */
function giltigt(data: unknown): Post[] {
  if (!Array.isArray(data)) throw new Halt('Manifestet är ingen lista.');
  const sett = new Set<string>();
  for (const p of data) {
    if (!p || typeof p.namn !== 'string' || !FIL.test(p.namn) || sett.has(p.namn) || !Number.isInteger(p.bytes) || p.bytes < 0 || typeof p.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(p.sha256)) throw new Halt(`Manifestet har en post som inte är en klippfil: ${JSON.stringify(p).slice(0, 120)}.`);
    sett.add(p.namn);
  }
  return data as Post[];
}
/** Whether a file of the manifest is home: its file in hem/ with its bytes (it is renamed in only when its sum matched). */
const hemma = (hem: string, p: Post) => { try { return statSync(path.join(hem, p.namn)).size === p.bytes; } catch { return false; } };

/**
 * Brings the manifest's files home into <out>/hem/: what is missing is asked for as one stream (POST /arkiv), split by
 * the manifest's bytes, and each file is checked against its sha256 as it arrives; one that does not match is not kept,
 * and is asked for again in the next round. Stops at until. Gives how many files are home.
 */
export async function ladda(m: Maskinen, out: string, manifest: Post[], until: number, now = Date.now): Promise<number> {
  const hem = path.join(out, 'hem');
  mkdirSync(hem, {recursive: true});
  const saknas = () => manifest.filter(p => !hemma(hem, p));
  for (let varv = 0; varv < 4 && saknas().length && now() < until; varv++) {
    const lista = saknas();
    let i = -1, kvar = 0, fd: number | null = null, h = createHash('sha256');
    const tmp = (k: number) => path.join(hem, `.${lista[k].namn}.tmp`);
    // (the next file of the stream: a file of no bytes is whole at once)
    const nasta = () => {
      for (;;) {
        if (fd !== null) {
          closeSync(fd); fd = null;
          const sum = h.digest('hex');
          if (sum === lista[i].sha256) renameSync(tmp(i), path.join(hem, lista[i].namn));
          else { rmSync(tmp(i), {force: true}); say(`  ${lista[i].namn}: sha256 skiljer från manifestet; den behålls inte`); }
        }
        if (++i >= lista.length) return;
        fd = openSync(tmp(i), 'w'); h = createHash('sha256'); kvar = lista[i].bytes;
        if (kvar > 0) return;
      }
    };
    try {
      const r = await m.raw('POST', '/arkiv', {namn: lista.map(p => p.namn)}, until - now());
      if (!r.ok || !r.body) throw new Error(`maskinen svarade ${r.status}`);
      nasta();
      for await (const bit of r.body as unknown as AsyncIterable<Uint8Array>) {
        let b = Buffer.from(bit);
        while (b.length && i < lista.length) {
          const n = Math.min(kvar, b.length);
          writeSync(fd!, b, 0, n); h.update(b.subarray(0, n)); kvar -= n; b = b.subarray(n);
          if (kvar === 0) nasta();
        }
      }
      if (i < lista.length) throw new Error(`strömmen tog slut vid ${lista[i].namn}`);
    } catch (e) {
      say(`  hämtningen bröts (${e instanceof Error ? e.message : String(e)}): ${saknas().length} filer kvar`);
    } finally {
      if (fd !== null) { closeSync(fd); rmSync(tmp(i), {force: true}); }
    }
    const kom = manifest.filter(p => hemma(hem, p));
    say(`  hemma: ${kom.length} av ${manifest.length} filer, ${(kom.reduce((s, p) => s + p.bytes, 0) / 1e6).toFixed(0)} av ${(manifest.reduce((s, p) => s + p.bytes, 0) / 1e6).toFixed(0)} MB`);
  }
  return manifest.filter(p => hemma(hem, p)).length;
}

/** The key the register here wants for a file that came home (klipp.ts nyckel, with the steps the key names at klipp.ts's versions), or why it does not fit. */
function passar(namn: string, text: string, rader: Map<string, Rad>, stammar: Map<string, string>): Nyckel | string {
  const id = stammar.get(namn.slice(0, namn.indexOf('.')));
  if (!id) return 'klippet finns inte i registret här';
  const rad = rader.get(id)!, org = rader.get(rad.original!);
  if (org?.slag !== 'original' || typeof org.sha256 !== 'string') return `originalet ${rad.original} finns inte i registret här`;
  let k: {efterarbete?: unknown};
  try { k = JSON.parse(text); } catch { return 'nyckeln är inte JSON'; }
  if (!Array.isArray(k?.efterarbete)) return 'nyckeln säger inga steg';
  const steg = k.efterarbete as {namn: string; version: number}[];
  for (const s of steg) {
    const v = typeof s?.namn === 'string' && Object.hasOwn(EFTERARBETEN, s.namn) ? EFTERARBETEN[s.namn] : null;
    if (!v || v.version !== s.version) return `efterarbetet ${String(s?.namn)} version ${String(s?.version)} är inte det klipp.ts har här${v ? ` (version ${v.version})` : ''}`;
  }
  if (filnamn(id, steg, steg.length ? EFTERARBETEN[steg.at(-1)!.namn].andelse : 'mp4') !== namn) return 'filens namn är inte det nyckeln säger';
  const want = nyckel({rutor: rad.rutor!, fps: rad.fps!}, org.sha256, steg);
  return duger(text, want) ? want : 'nyckeln stämmer inte med registret här (originalet, rutorna, bildtakten eller skärningens version)';
}

/** Renames a file into place; a file a player holds a moment (Windows) is waited out, another volume is copied. */
function flytta(fran: string, till: string) {
  for (let i = 0; ; i++) {
    try { renameSync(fran, till); return; }
    catch (e) {
      const kod = (e as NodeJS.ErrnoException).code ?? '';
      if (kod === 'EXDEV') { copyFileSync(fran, till); unlinkSync(fran); return; }
      if (i >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(kod)) throw new Error(`${path.basename(till)} hålls av ett annat program (${kod}); kör hamta igen om en stund`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50 * (i + 1));
    }
  }
}

/**
 * Moves the files that came home (<out>/hem/) into filmen/klipp/<person>/<kamera>/, a clip file and its key at a time,
 * under klipp.ts's lock for the person and camera: only a pair whose sums are the manifest's and whose key fits the
 * register here, never over a file whose key already says the same (that one is there already). As klipp.ts: the old key
 * goes first, the file is renamed in, the key is written last.
 */
export async function flyttaIn(root: string, person: string, kamera: string, out: string, manifest: Post[]): Promise<Pick<Rapport, 'in' | 'fanns' | 'inte'>> {
  const rader = registret(root, person, kamera), stammar = new Map<string, string>();
  for (const r of rader.values()) if (r.slag === 'klipp') stammar.set(filnamn(r.id, [], 'x').slice(0, -2), r.id);
  const hem = path.join(out, 'hem'), mapp = path.join(root, KLIPP, person, kamera), las = `${KLIPP}/${person}/${kamera}`;
  const per = new Map(manifest.map(p => [p.namn, p]));
  const svar: Pick<Rapport, 'in' | 'fanns' | 'inte'> = {in: [], fanns: [], inte: []};
  for (const p of manifest) {
    if (p.namn.endsWith('.nyckel')) continue;
    const inte = (varfor: string) => { svar.inte.push({fil: p.namn, varfor}); };
    const k = per.get(`${p.namn}.nyckel`);
    if (!k) { inte('manifestet har ingen nyckel till den'); continue; }
    const fil = path.join(hem, p.namn), nyckelFil = path.join(hem, k.namn), dit = path.join(mapp, p.namn);
    if (!existsSync(fil) || !existsSync(nyckelFil)) {
      // (moved in by an earlier round of the same run: the file there is the manifest's)
      if (existsSync(dit) && existsSync(nyckelFil) && await sha256(dit) === p.sha256) svar.fanns.push(p.namn); else inte('kom inte hem');
      continue;
    }
    if (await sha256(fil) !== p.sha256 || await sha256(nyckelFil) !== k.sha256) { inte('sha256 skiljer från manifestet'); continue; }
    const text = readFileSync(nyckelFil, 'utf8'), want = passar(p.namn, text, rader, stammar);
    if (typeof want === 'string') { inte(want); continue; }
    try {
      const gick = await withLock(root, las, async () => {
        if (existsSync(dit) && duger(await readTextOrNull(`${dit}.nyckel`), want)) return 'fanns' as const;
        mkdirSync(mapp, {recursive: true});
        rmSync(`${dit}.nyckel`, {force: true});   // first: a file without its key is never trusted
        flytta(fil, dit);
        replaceFileSync(`${dit}.nyckel`, text);
        return 'in' as const;
      });
      svar[gick].push(p.namn);
    } catch (e) {
      inte(e instanceof StoreError ? `klippmappen hölls av en annan körning (${e.message}): kör hamta igen` : e instanceof Error ? e.message : String(e));
    }
  }
  return svar;
}

/** The end of a run: the manifest (from the machine while it lives, else the one kept), the files home, moved in, and the report. */
async function hem(root: string, out: string, k: Korning, m: Maskinen | null, until: number, gickInte: Rapport['gickInte']): Promise<Rapport> {
  let manifest: Post[] = [];
  const kept = textOrNull(path.join(out, 'manifest.json'));
  if (kept !== null) manifest = giltigt(JSON.parse(kept));
  if (m) {
    try {
      const r = await m.json('GET', '/manifest');
      if (r.status !== 200) throw new Error(`maskinen svarade ${r.status}`);
      manifest = giltigt(r.data);
      replaceFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
    } catch (e) { say(`Manifestet kom inte från maskinen (${e instanceof Error ? e.message : String(e)})${kept ? ': det sparade gäller' : ''}.`); }
  }
  const klipp = manifest.filter(p => !p.namn.endsWith('.nyckel')).length;
  say(`Manifestet: ${klipp} klippfiler med nycklar, ${(manifest.reduce((s, p) => s + p.bytes, 0) / 1e6).toFixed(0)} MB.`);
  const hemmaNu = m ? await ladda(m, out, manifest, until) : manifest.filter(p => hemma(path.join(out, 'hem'), p)).length;
  const flytt = await flyttaIn(root, k.person, k.kamera, out, manifest);
  const rapport: Rapport = {hemma: hemmaNu, manifest: manifest.length, ...flytt, gickInte};
  replaceFileSync(path.join(out, 'rapport.json'), JSON.stringify(rapport, null, 1) + '\n');
  say(`Hemma: ${hemmaNu} av ${manifest.length} filer. Inflyttade i ${KLIPP}/${k.person}/${k.kamera}/: ${flytt.in.length} filer; fanns redan med samma nyckel: ${flytt.fanns.length}; inte inflyttade: ${flytt.inte.length}.`);
  for (const x of flytt.inte.slice(0, 20)) say(`  ${x.fil}: ${x.varfor}`);
  if (flytt.inte.length > 20) say(`  … och ${flytt.inte.length - 20} till (${path.join(out, 'rapport.json')})`);
  if (gickInte.length) {
    say(`Gick inte på maskinen (${gickInte.length}):`);
    for (const x of gickInte.slice(0, 20)) say(`  ${x.id}: ${x.varfor}`);
  }
  return rapport;
}

const lasKorning = (out: string): Korning => {
  const text = textOrNull(path.join(out, 'korning.json'));
  if (text === null) throw new Halt(`${out} har ingen korning.json: ingen körning med maskin.`);
  const k = JSON.parse(text) as Korning;
  remember(k.hemlighet ?? '');
  return k;
};
const utmapp = (root: string, korning: string) => {
  if (!korning) throw new Halt('Säg körningen: mappens namn i slask/filmen/ (klipp-<person>-<kamera>-…).');
  return path.isAbsolute(korning) || korning.includes('/') || korning.includes('\\') ? path.resolve(korning) : path.join(root, 'slask/filmen', korning);
};
/** Whether the run folder's ledger has the machine open. */
const oppen = (out: string, id: string) => {
  const text = textOrNull(path.join(out, 'liggare.json'));
  try { return !!(text && (JSON.parse(text).pods as Entry[]).some(e => e.id === id && !e.ended)); } catch { return true; }
};

// ── The commands ────────────────────────────────────────────────────────────────

const ANVAND = 'Använd: kor <person> <kamera> [id …] [--variant <namn>] [--arbetare 8] [--commit <hash>] [--torr], lage <körning>, hamta <körning> [--nu], stang <körning> (se överst i filen).';

/** kor (see the head of the file). Gives the run's folder, or null for a dry run. */
export async function kor(argv: string[], root = CASINO, deps: Deps = {}): Promise<{korning: string; ut: string} | null> {
  const {named, plain} = options(argv), [person, kamera, ...givna] = plain;
  const variant = named.variant ?? null, antal = Number(named.arbetare ?? 8), dry = 'torr' in named, now = deps.now ?? Date.now;
  const caps = {perHourMax: Number(named['hogst-per-timme'] ?? 0.6), minutesMax: Number(named.minuter ?? 240), usdMax: Number(named.tak ?? 3)};
  if (!person || !kamera) throw new Halt(ANVAND);
  if (!NAMN.test(person) || !NAMN.test(kamera)) throw new Halt('Person och kamera skrivs med små bokstäver, siffror och bindestreck (viktor-berg plats4).');
  if (variant !== null && (!NAMN.test(variant) || !Object.hasOwn(EFTERARBETEN, variant))) throw new Halt(`Varianten ${variant} har inget verktyg i filmen/klipp.ts (EFTERARBETEN: ${Object.keys(EFTERARBETEN).join(', ')}).`);
  if (!Number.isInteger(antal) || antal < 1 || antal > 32) throw new Halt('--arbetare är ett heltal från 1 till 32.');
  if (![caps.perHourMax, caps.minutesMax, caps.usdMax].every(x => x > 0)) throw new Halt('--hogst-per-timme, --minuter och --tak är tal över noll.');
  const rader = registret(root, person, kamera);
  const ider = givna.length ? [...new Set(givna)] : [...rader.values()].filter(r => r.slag === 'klipp').map(r => r.id);
  if (!ider.length) throw new Halt('Registret har inga klipprader.');
  const fel = ider.filter(id => !ID.test(id) || rader.get(id)?.slag !== 'klipp' || rader.get(rader.get(id)!.original!)?.slag !== 'original' || !Array.isArray(rader.get(id)!.rutor));
  if (fel.length) throw new Halt(`Inga klipprader med original i registret: ${fel.slice(0, 8).join(', ')}${fel.length > 8 ? ` och ${fel.length - 8} till` : ''}.`);

  // The commit the machine clones: one GitHub has, whose service is this tool's.
  const git = deps.git ?? gitHar(root);
  git.fetch();
  const ref = named.commit ?? 'origin/main', commit = git.commit(ref);
  if (!commit) throw new Halt(`${ref} är ingen commit här.`);
  if (!git.onGitHub(commit)) throw new Halt(`GitHub har inte commit ${commit.slice(0, 8)} (${ref}): maskinen hämtar koden, registret och originalen därifrån. Pusha den först, eller ta en commit som origin/main har.`);
  const repo = githubUrl(git.url());
  if (!repo) throw new Halt('origin är inte ett repo på GitHub: maskinen klonar det publika repot därifrån.');
  if (git.changed(commit, [MASKIN]).length) throw new Halt(`${MASKIN} här är inte commitens ${commit.slice(0, 8)}: maskinen kör commitens tjänst, och den ska tala samma språk som det här verktyget. Committa och pusha verktyget först.`);
  const skiljer = git.changed(commit, beroenden(root, person, kamera));

  const delar = dela(ider, rader, antal), rutor = delar.reduce((s, a) => s + a.rutor, 0), original = delar.reduce((s, a) => s + a.original.length, 0);
  const jobb = Math.max(...delar.map(a => a.rutor * S_RUTA + a.original.length * S_ORIGINAL)) / 60, skattat = Math.ceil(UPP_MIN + jobb + HEM_MIN);
  const uppdrag: Uppdrag = {person, kamera, variant, arbetare: delar.map(a => a.ider)};
  say(`Klippen på en hyrd maskin: ${person} ${kamera}${variant ? `, varianten ${variant}` : ', snitten som de är'}; ${ider.length} klipp ur ${original} original, ${rutor} rutor.`);
  say(`Commit: ${commit.slice(0, 8)} (${ref}), som GitHub har; maskinen klonar ${repo} vid den.`);
  if (skiljer.length) say(`OBS: ${skiljer.length === 1 ? 'den här filen' : `de här ${skiljer.length} filerna`} skiljer sig här från commiten, och maskinen gör klippen med commitens: ${skiljer.slice(0, 12).join(', ')}${skiljer.length > 12 ? ' …' : ''}. Ett klipp vars nyckel inte stämmer med registret här flyttas inte in.`);
  else say('Filerna klippen görs av är desamma här som i commiten.');
  say(`Arbetare: ${delar.length}, varje original hos en:`);
  delar.forEach((a, i) => say(`  ${i + 1}: ${a.ider.length} klipp, ${a.rutor} rutor (${a.original.join(', ')})`));
  say(`Skattat, inte mätt: ${UPP_MIN} min att sätta upp maskinen, ${Math.ceil(jobb)} min för klippen (${S_RUTA} s per ruta och arbetare, ${S_ORIGINAL} s per original), ${HEM_MIN} min hem: cirka ${skattat} min.`);
  const start = JSON.stringify(uppdrag);
  say(`Det som lämnar datorn, och inget annat: till RunPod maskinens beställning (namnet, avbilden ${IMAGE}, maskinen, disken ${DISK_GB} GB, porten ${PORT}/http, startkommandot som klonar repot vid commiten, och i miljön KLIPP_REPO ${repo}, KLIPP_COMMIT ${commit}, KLIPP_SECRET, körningens hemlighet, och KLIPP_LEVER_S, hur länge maskinen får leva innan den förstör sig själv); till maskinen uppdraget {person, kamera, variant, arbetare} med ${ider.length} id (${(start.length / 1000).toFixed(1)} kB text), frågor om läget och namnen på filerna den ska skicka hem. Ingen fil.`);

  const home = ledgerHome(root), stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  let korning = `klipp-${person}-${kamera}-${stamp}`;
  for (let n = 2; existsSync(path.join(root, 'slask/filmen', korning)); n++) korning = `klipp-${person}-${kamera}-${stamp}-${n}`;
  const out = path.join(root, 'slask/filmen', korning);
  const before = await balance();
  say(`Saldo: ${before ?? '?'} USD`);
  let hemlighet = '';
  const {entry, left} = await book(home, out, caps, async (left) => {
    say(`Tidigare körningar i ut-mappen: ${left.usedMin.toFixed(1)} min, ${left.usedUsd.toFixed(3)} USD; dygnet på datorn: ${left.dayUsd.toFixed(3)} av ${DAY_USD} USD. Kvar: ${left.leftMin.toFixed(1)} min och ${left.leftUsd.toFixed(3)} USD.`);
    const existing = await pods();
    say(`Maskiner på kontot före: ${existing.length}${existing.length ? ' (rörs inte)' : ''}`);
    for (const p of existing) say(`  ${brief(p)}`);
    const mine = existing.filter(p => OURS.some(o => String(p.name).startsWith(o)) && p.status !== 'TERMINATED');
    if (mine.length) throw new Halt(`En maskin från verktygen här finns redan på kontot (${mine.map(p => `${p.id} "${p.name}"`).join(', ')}): stäng den först.`);
    const {val, over} = await maskinerna(caps.perHourMax, left, skattat);
    say(`Maskiner som räcker, i den ordning de prövas: ${val.slice(0, 6).map(v => `${v.label} ${v.pris} USD/h`).join('; ') || 'inga'}`);
    if (over.length) say(`  för dyra eller för lite tid kvar: ${over.slice(0, 4).map(v => `${v.label} ${v.pris} USD/h`).join('; ')}`);
    if (!val.length) throw new Halt(`Ingen maskin med ${VCPU} vCPU för högst ${caps.perHourMax} USD i timmen har lediga platser och hinner klippen inom det som är kvar av taken just nu.`);
    const forst = val[0], grans = Math.min(left.leftMin, left.leftUsd / forst.pris * 60) - 2;
    say(`Valet: ${forst.vad} (${forst.cloud}), ${forst.pris} USD/h med disken: skattat ${round(forst.pris * skattat / 60, 2)} USD för ${skattat} min; som mest ${round(forst.pris * grans / 60, 2)} USD (maskinen förstörs senast efter ${Math.floor(grans)} min).`);
    if (dry) { say('Torrkörning: ingen maskin hyrs.'); return null; }
    hemlighet = randomBytes(24).toString('hex');
    remember(hemlighet);
    const name = `${NAME}-${stamp.replace('-', '').slice(0, 12)}`;
    // (each machine is told how long it may live at its own price: what is left of the folder's minutes and money, as
    // deadlineFor counts it here, without the two minutes the run keeps for itself)
    const lever = (pris: number) => String(Math.max(60, Math.round(Math.min(left.leftMin, left.leftUsd / pris * 60) * 60)));
    const env = (pris: number) => ({KLIPP_REPO: repo, KLIPP_COMMIT: commit, KLIPP_SECRET: hemlighet, KLIPP_LEVER_S: lever(pris)});
    const got = await order(name, val.slice(0, 8).map(v => ({label: v.label, body: {name, image: IMAGE, ...v.compute, disk: DISK_GB, ports: [`${PORT}/http`], env: env(v.pris), entrypoint: ['bash', '-c'], cmd: [BOOT]}})));
    if (!got) throw new Halt('Ingen maskin gick att få.');
    const v = val[got.at], cost = Number(got.pod.cost);
    return {id: String(got.pod.id), name, gpu: v.vad, cloud: v.cloud, perHour: cost > 0 ? round(cost + DISK_USD_PER_HOUR) : v.pris, created: new Date().toISOString()};
  }, async (e) => terminate(e.id));
  if (!entry) {
    try { if (!readdirSync(out).length) rmdirSync(out); } catch { /* a folder with a ledger stays */ }
    return null;
  }

  const began = Date.parse(entry.created), id = entry.id, deadline = deadlineFor(began, left, entry.perHour);
  const k: Korning = {person, kamera, variant, commit, arbetare: uppdrag.arbetare, maskin: id, hemlighet, deadline, skapad: entry.created};
  replaceFileSync(path.join(out, 'korning.json'), JSON.stringify(k, null, 1) + '\n');
  (deps.guard ?? startGuard)(out, id, deadline);
  const hint = `node filmen/klipp-runpod.ts stang ${korning}`, close = closer(home, out, id, hint);
  say(`Maskin ${id}: ${entry.gpu} (${entry.cloud}), ${entry.perHour} USD/h. Förstörs senast ${klockan(deadline)}. Körningen: ${korning}.`);
  const avbryt = () => { void close('avbruten').finally(() => process.exit(130)); };
  const signaler = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;
  for (const s of signaler) process.on(s, avbryt);
  const mins = () => minutes(now() - began), paus = () => timing.sleep(deps.poll ?? 15000);
  let how = 'klar';
  try {
    if (entry.perHour > caps.perHourMax + 1e-9) throw new Halt(`Maskinen kostar ${entry.perHour} USD/h, mer än ${caps.perHourMax}.`);
    // 1. The machine up.
    for (let last = ''; ;) {
      const r = await api('GET', `/pods/${id}`), status = r.json?.status ?? `http ${r.status}`;
      if (status !== last) { say(`${mins()} maskinen: ${status}`); last = status; }
      if (status === 'RUNNING') break;
      if (status === 'TERMINATED' || status === 'ERROR' || status === 'EXITED') throw new Halt(`Maskinen: ${status}.`);
      if (now() - began > UPP_GRANS_MIN * 60000) throw new Halt(`Maskinen kom inte igång på ${UPP_GRANS_MIN} minuter.`);
      await paus();
    }
    // 2. Its service set up.
    const m = maskinen(id, hemlighet);
    for (let steg = ''; ;) {
      let svar: Lage | null = null;
      try { const r = await m.json<Lage>('GET', '/lage'); if (r.status === 200) svar = r.data; } catch { /* not up yet */ }
      if (svar && svar.steg !== steg) { say(`${mins()} maskinens tjänst: ${svar.steg}`); steg = svar.steg; }
      if (svar?.steg === 'redo') { say(svar.logg.slice(-4).map(l => `  ${l}`).join('\n')); break; }
      if (svar?.steg === 'foll') { say(svar.logg.slice(-12).join('\n')); throw new Halt(`Maskinen gick inte att sätta upp: ${svar.fel}`); }
      if (now() - began > REDO_GRANS_MIN * 60000) { if (svar) say(svar.logg.slice(-12).join('\n')); throw new Halt(`Maskinens tjänst var inte redo efter ${REDO_GRANS_MIN} minuter.`); }
      await paus();
    }
    // 3. The job.
    const s = await m.json('POST', '/start', uppdrag);
    if (s.status !== 200) throw new Halt(`Uppdraget startade inte: ${s.status} ${JSON.stringify(s.data)}`);
    say(`${mins()} ${uppdrag.arbetare.length} arbetare igång.`);
    const sett = new Map<number, string>();
    let svar: Lage | null = null;
    for (;;) {
      try { const r = await m.json<Lage>('GET', '/lage'); if (r.status === 200) svar = r.data; } catch { /* the proxy a moment away */ }
      for (const a of svar?.arbetare ?? []) {
        const rad = `arbetare ${a.nr}: ${a.klara} av ${a.ider} klara${a.inte.length ? `, ${a.inte.length} gick inte` : ''}${a.kod !== null ? ` (slutade med ${a.kod})` : ''}`;
        if (sett.get(a.nr) !== rad) { say(`${mins()} ${rad}`); sett.set(a.nr, rad); }
      }
      if (svar?.steg === 'klar') break;
      if (now() > deadline - RESERV_MIN * 60000) { say(`${mins()} Tiden räcker inte för fler klipp: det som är klart hämtas hem.`); break; }
      await paus();
    }
    // 4. Home.
    const gickInte = (svar?.arbetare ?? []).flatMap(a => a.inte);
    const rapport = await hem(root, out, k, m, deadline - 2 * 60000, gickInte);
    if (rapport.hemma < rapport.manifest) how = 'klar, men allt kom inte hem';
  } catch (e) {
    how = 'föll';
    throw e;
  } finally {
    for (const s of signaler) process.off(s, avbryt);
    await close(how);
    await afterwards(id, NAME, before);
  }
  return {korning, ut: out};
}

/** lage: what the run's machine is doing, from its own service (free). */
export async function lage(korning: string, root = CASINO) {
  const out = utmapp(root, korning), k = lasKorning(out);
  say(`Körningen ${path.basename(out)}: ${k.person} ${k.kamera}${k.variant ? `, ${k.variant}` : ''}, commit ${k.commit.slice(0, 8)}; maskin ${k.maskin}, ${oppen(out, k.maskin) ? `öppen i liggaren, förstörs senast ${klockan(k.deadline)}` : 'stängd i liggaren'}.`);
  try {
    const r = await maskinen(k.maskin, k.hemlighet).json<Lage>('GET', '/lage');
    if (r.status !== 200) throw new Error(`svaret ${r.status}`);
    say(`Läget: ${r.data.steg}${r.data.fel ? ` (${r.data.fel})` : ''}`);
    for (const a of r.data.arbetare) say(`  arbetare ${a.nr}: ${a.klara} av ${a.ider} klara${a.inte.length ? `, ${a.inte.length} gick inte` : ''}${a.kod !== null ? ` (slutade med ${a.kod})` : ''}`);
    if (!r.data.arbetare.length) say(r.data.logg.slice(-6).map(l => `  ${l}`).join('\n'));
  } catch (e) { say(`Maskinens tjänst svarar inte (${e instanceof Error ? e.message : String(e)}).`); }
}

/** hamta: for a kor that stopped, brings home what is finished, moves it in and destroys the machine. */
export async function hamta(korning: string, nu: boolean, root = CASINO) {
  const out = utmapp(root, korning), k = lasKorning(out), home = ledgerHome(root), upp = oppen(out, k.maskin) && Date.now() < k.deadline;
  const m = upp ? maskinen(k.maskin, k.hemlighet) : null;
  let gickInte: Rapport['gickInte'] = [];
  if (m) {
    try {
      const r = await m.json<Lage>('GET', '/lage');
      if (r.status === 200) {
        if ((r.data.steg === 'arbetar' || r.data.steg === 'installerar') && !nu) throw new Halt(`Maskinen arbetar ännu (${r.data.arbetare.reduce((s, a) => s + a.klara, 0)} av ${r.data.arbetare.reduce((s, a) => s + a.ider, 0)} klara): vänta, eller hamta ${path.basename(out)} --nu för att ta hem det som är klart och förstöra maskinen.`);
        gickInte = r.data.arbetare.flatMap(a => a.inte);
      }
    } catch (e) { if (e instanceof Halt) throw e; }
  } else say('Maskinen är inte uppe längre: det som redan kom hem flyttas in.');
  try { await hem(root, out, k, m, k.deadline - 2 * 60000, gickInte); }
  finally { if (oppen(out, k.maskin)) await closer(home, out, k.maskin, `node filmen/klipp-runpod.ts stang ${path.basename(out)}`)('hamta'); }
}

/** stang: destroys the run's machine if it is still there, and closes it in the ledgers. */
export async function stang(korning: string, root = CASINO) {
  await stangUt(utmapp(root, korning));
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  try {
    if (command === 'kor') await kor(rest);
    else if (command === 'lage') await lage(rest[0]);
    else if (command === 'hamta') await hamta(rest.filter(a => a !== '--nu')[0], rest.includes('--nu'));
    else if (command === 'stang') await stang(rest[0]);
    else throw new Halt(ANVAND);
    process.exit(0);
  } catch (e) {
    console.error(hide(e instanceof Halt || e instanceof StoreError ? e.message : `${(e as Error).stack ?? e}`));
    process.exit(1);
  }
}
