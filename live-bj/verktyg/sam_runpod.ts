// SAM 3D Body on a hired machine at RunPod, for our own figure's film only (live-bj/README.md, "Djup ur SAM 3D Body"):
// the live table's frames are read on this computer's processor (sam_runpod.py las) and never sent. Hires the cheapest
// card that is enough, sets the model up there, sends the pictures of each list that sam_runpod.py rutor wrote, reads
// them with sam_runpod.py las, brings each answer home as <ut-mapp>/<the list's folder>.json and destroys the machine.
//
// What may be sent (plans, held by live-bj/tester/sam-runpod.test.ts): only the frames of a list that sam_runpod.py
// rutor cut from one of our own films. Where things lie is decided by their real paths on the disk
// (lagret/may-leave.ts), before any picture is read: the list really lies under slask/ and never under a folder named
// live-bj or private (so not in slask/live-bj/, where the live film's frames are cut for the run on this computer); each
// picture is a plain file name beside the list, with one name on the disk; and the list says which film it was cut
// from (filmFran), a film that is still there and really lies among our own (OWN_FILMS), not the live table's. A list
// that fails any of it is refused whole, and nothing of it is read.
//
//   node live-bj/verktyg/sam_runpod.ts lista                     the balance and the account's machines (none is touched)
//   node live-bj/verktyg/sam_runpod.ts kor <ut-mapp> <lista.json> [<lista.json> ...] [--torr]   --torr: everything but the hiring
//        [--hogst-per-timme 0.35] [--minuter 90] [--tak 3]                 the most a card may cost an hour, and the ceilings for all runs together
//   node live-bj/verktyg/sam_runpod.ts stang <ut-mapp>           destroys every machine of the run folder (from both ledgers) that is still there, and closes it
//
// The keys are read from the key file in the repository's root (RUNPOD_API_KEY, HF_TOKEN) inside this script and are
// never printed, logged or written: every line printed goes through hide(). HF_TOKEN goes to the hired machine as an
// environment variable, since the model's checkpoint is gated; the machine is destroyed afterwards. The machine's own
// service answers only calls that carry a secret made for the run.
//
// Money and time: the ledger <ut-mapp>/liggare.json keeps every machine started for that run folder, its price an hour and
// its minutes, and all its runs together get at most --minuter (90) of machine time and --tak (3) USD. The computer's
// ledger (MACHINES, in the main checkout that every working copy shares: filmen/liggare.ts ledgerHome) keeps every
// machine of every run folder: from it the day's cap is counted (DAY_USD in DAY_HOURS, AGENTS.md rule 1), and a machine
// that is not closed in it stops the next run (one machine at a time; stang closes what a stopped run left). From reading
// the ledgers until the machine's row is written, and for every close, a run holds one lock (lagret/write-lock.ts), so
// that two runs at once can neither both hire nor write over each other's rows; a run that waits longer than the lock's
// patience is refused. A run's machine is destroyed at its share of the folder's time (sooner where its price would pass
// what is left of the caps) by a timer here, by a guard process started beside it (vakt, which survives this one), and in
// finally when anything fails. A machine is closed in the ledgers only when it is gone: one that could not be destroyed
// stays open, its minutes counting. No storage volume, nothing done to a machine this tool did not start.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {parseEnv} from 'node:util';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ledgerHome} from '../../filmen/liggare.ts';
import {mayLeave, reallyUnder} from '../../lagret/may-leave.ts';
import {StoreError, replaceFileSync, textOrNull, withLock} from '../../lagret/write-lock.ts';

const SELF = fileURLToPath(import.meta.url), HERE = path.dirname(SELF), CASINO = path.resolve(HERE, '..', '..');
const KEY_FILE = path.join(CASINO, '.env.local');
const SERVER = path.join(HERE, 'sam_runpod.py');
const LIVE_FILM = 'kalla.mp4';   // the live table's film (data/kalla.json): its frames stay on this computer
/** Where a list of frames to send may lie, and where a film of our own lies (the doll's recordings, a trial's film, a proof's, a person's doll film), from the repo root. */
const LISTS = ['slask'], OWN_FILMS = ['dockan/inspelningar', 'slask', 'domen/prov', 'personen/korningar'];
/** A picture of a list: a file name as sam_runpod.py rutor writes it (t0000100.png), nothing that names a folder. */
const PICTURE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:png|jpg)$/;
const API = 'https://api.runpod.io/v2';
// PyTorch's own small image (3.4 GB): Python 3.11 as sam-3d-body's INSTALL.md asks, and PyTorch 2.7.1, the least DINOv3 asks.
const IMAGE = 'pytorch/pytorch:2.7.1-cuda12.6-cudnn9-runtime', CUDA = '12.6';
const NAME = 'casino-sam-prov';
const PORT = 8000;

export class Halt extends Error {}
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let runpodKey = '', hfToken = '', secret = '';
const hide = (text: string) => [runpodKey, hfToken, secret].filter(v => v.length > 6).reduce((t, v) => t.split(v).join('***'), String(text));
const say = (text: string) => console.log(hide(text));

function keys() {
  if (runpodKey) return;
  if (!existsSync(KEY_FILE)) throw new Halt('Nyckelfilen i repots rot saknas.');
  const env = parseEnv(readFileSync(KEY_FILE, 'utf8'));
  runpodKey = env.RUNPOD_API_KEY ?? '';
  hfToken = env.HF_TOKEN ?? '';
  if (!runpodKey) throw new Halt('RUNPOD_API_KEY saknas i nyckelfilen.');
}

type Answer = {status: number; ok: boolean; json: any; text: string};
async function api(method: string, route: string, body?: unknown, timeoutMs = 60000): Promise<Answer> {
  keys();
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(API + route, {method, headers: {Authorization: `Bearer ${runpodKey}`, 'Content-Type': 'application/json'},
        body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs)});
      const text = await r.text();
      let json: any = null;
      try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
      if (r.status === 429 && attempt < 5) { await sleep(1000 * Number(r.headers.get('retry-after') ?? 5)); continue; }
      return {status: r.status, ok: r.ok, json, text: hide(text).slice(0, 400)};
    } catch (e) {
      if (method === 'POST' || attempt >= 4) throw e;   // a create is never sent twice blindly
      await sleep(3000);
    }
  }
}

/** A machine in one line: never its environment, which holds the run's secrets. */
const brief = (p: any) => `${p.id} "${p.name}" ${p.status} ${p.gpu?.id ?? p.cpu?.id ?? '-'} ${p.cloud ?? ''} ${p.cost ?? '?'} USD/h${p.createdAt ? ` skapad ${p.createdAt}` : ''}`;

async function pods(): Promise<any[]> {
  const all: any[] = [];
  let cursor = '';
  for (let page = 0; page < 20; page++) {
    const r = await api('GET', `/pods${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
    if (!r.ok) throw new Halt(`Listan över maskiner: ${r.status} ${r.text}`);
    all.push(...(r.json?.pods ?? []));
    if (!r.json?.pagination?.hasNextPage) break;
    cursor = r.json.pagination.nextCursor;
  }
  return all;
}

async function balance(): Promise<number | null> {
  const r = await api('GET', '/billing/balance');
  if (!r.ok) { say(`  saldot gick inte att läsa: ${r.status} ${r.text}`); return null; }
  return r.json?.balanceAmount ?? null;
}

async function lista() {
  const b = await balance();
  say(`Saldo: ${b ?? '?'} USD`);
  const all = await pods();
  say(`Maskiner på kontot: ${all.length}`);
  for (const p of all) say(`  ${brief(p)}`);
}

// ── The ledgers ───────────────────────────────────────────────────────────────

export type Entry = {id: string; name: string; gpu: string; cloud: string; perHour: number; created: string; ended?: string; minutes?: number; usd?: number; how?: string};
/** A row of the computer's ledger: a machine, and the run folder whose ledger has it too. */
export type Machine = Entry & {ut: string};
type Ledger<E = Entry> = {about: string; pods: E[]};
/** The computer's ledger, from ledgerHome: every machine of every run folder and working copy. */
export const MACHINES = '.runtime/runpod/maskiner.json';
/** AGENTS.md rule 1: RunPod at most DAY_USD dollars within DAY_HOURS, counted over the computer's ledger. */
export const DAY_USD = 50, DAY_HOURS = 24;
const ABOUT = 'Varje maskin som live-bj/verktyg/sam_runpod.ts har hyrt hos RunPod: pris i timmen, minuter och kostnad (pris gånger tid, skattad).';
const ledgerFile = (out: string) => path.join(out, 'liggare.json');
/** A ledger as it lies, or an empty one where there is none; one that cannot be read or is no ledger stops the run (never read as empty). */
function readBook<E>(file: string, about: string): Ledger<E> {
  const text = textOrNull(file);
  if (text === null) return {about, pods: []};
  let book: Ledger<E>;
  try { book = JSON.parse(text); } catch { throw new Halt(`${file} är ingen giltig JSON: laga eller flytta den först.`); }
  if (!Array.isArray(book?.pods)) throw new Halt(`${file} har ingen lista pods: laga den först.`);
  return book;
}
const readLedger = (out: string) => readBook<Entry>(ledgerFile(out), ABOUT);
const readMachines = (home: string) => readBook<Machine>(path.join(home, MACHINES), `${ABOUT} Alla ut-mappar och arbetskopior på den här datorn: dygnstaket räknas härifrån.`);
// (whole or as it was: a temporary file renamed into place)
const saveLedger = (out: string, book: Ledger) => replaceFileSync(ledgerFile(out), JSON.stringify(book, null, 1) + '\n');
const saveMachines = (home: string, book: Ledger<Machine>) => replaceFileSync(path.join(home, MACHINES), JSON.stringify(book, null, 1) + '\n');
const minutesOf = (e: Entry) => e.minutes ?? (Date.now() - Date.parse(e.created)) / 60000;
const usdOf = (e: Entry) => e.usd ?? e.perHour * minutesOf(e) / 60;
const code = (error: unknown) => (error as NodeJS.ErrnoException)?.code ?? (error instanceof Error ? error.message : String(error));

/** Destroys a machine this tool started, and makes sure it is gone. */
async function terminate(id: string): Promise<boolean> {
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const r = await api('DELETE', `/pods/${id}`);
      if (r.ok || r.status === 404) {
        const after = await api('GET', `/pods/${id}`);
        if (after.status === 404 || after.json?.status === 'TERMINATED') return true;
      } else say(`  stängningen: ${r.status} ${r.text}`);
    } catch (e) { say(`  stängningen: ${(e as Error).message}`); }
    await sleep(5000);
  }
  return false;
}

/**
 * Closes a machine that is gone in both ledgers, under their lock (home: ledgerHome), with the same end, minutes and
 * cost in each; a row already closed stays as it is. The row, or undefined where neither ledger has it.
 */
export async function closeMachine(home: string, out: string, id: string, how: string): Promise<Entry | undefined> {
  return withLock(home, MACHINES, async () => {
    const ended = new Date().toISOString();
    const close = (e: Entry) => {
      e.ended = ended;
      e.minutes = Math.round((Date.parse(ended) - Date.parse(e.created)) / 600) / 100;
      e.usd = Math.round(e.perHour * e.minutes / 60 * 10000) / 10000;
      e.how = how;
    };
    const all = readMachines(home), machine = all.pods.find(p => p.id === id);
    if (machine && !machine.ended) { close(machine); saveMachines(home, all); }
    const book = existsSync(ledgerFile(out)) ? readLedger(out) : null, row = book?.pods.find(p => p.id === id);
    if (book && row && !row.ended) { close(row); saveLedger(out, book); }
    return row ?? machine;
  });
}

// ── A run ───────────────────────────────────────────────────────────────────

function options(argv: string[]) {
  const named: Record<string, string> = {}, plain: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--torr') named.torr = 'ja';
    else if (argv[i].startsWith('--')) named[argv[i].slice(2)] = argv[++i];
    else plain.push(argv[i]);
  }
  return {named, plain};
}

/** real: where the picture really lies, the path that is read and sent. */
type Plan = {name: string; folder: string; film: string; camera: any; pictures: {picture: string; t: number; box: number[]; real: string}[]};

/**
 * The lists sam_runpod.py rutor wrote: each is sent under its folder's name. Refused, before any picture is read (see
 * the head of this file): a list that does not really lie under slask/, or lies among what never leaves; one cut from
 * the live table's film, or that cannot show a film of our own it was cut from; a picture that is not a plain file
 * beside the list.
 */
export function plans(files: string[], root: string = CASINO): Plan[] {
  return files.map(file => {
    if (!existsSync(file)) throw new Halt(`${file} finns inte.`);
    const listAt = mayLeave(file, root, LISTS);
    if (!listAt.real) throw new Halt(`${file} ${listAt.why}: listans rutor lämnar inte datorn. Rutor ur vår egen dockfilm skärs till en mapp under slask/ som inte heter live-bj.`);
    const list = JSON.parse(readFileSync(listAt.real, 'utf8')), folder = path.dirname(listAt.real), within = [path.posix.dirname(listAt.rel)];
    const name = path.basename(folder).replace(/[^A-Za-z0-9._-]/g, '-');
    if (String(list.film) === LIVE_FILM) throw new Halt(`${file} är tagen ur livebordets film: de rutorna lämnar inte datorn. Läs dem här med sam_runpod.py las.`);
    if (typeof list.filmFran !== 'string' || !list.filmFran) throw new Halt(`${file} säger inte vilken film den är tagen ur (filmFran): skriv den igen med sam_runpod.py rutor, så att det går att se att rutorna är ur vår egen film.`);
    const filmAt = mayLeave(path.join(root, list.filmFran), root, OWN_FILMS);
    if (!filmAt.real) throw new Halt(`${file} är tagen ur ${list.filmFran}, som ${filmAt.why}: bara rutor ur vår egen dockfilm skickas.`);
    if (!Array.isArray(list.pictures)) throw new Halt(`${file} har inga bilder.`);
    const pictures = list.pictures.map((p: {picture: unknown; t: number; box: number[]}) => {
      if (typeof p?.picture !== 'string' || !PICTURE.test(p.picture)) throw new Halt(`${file}: bilden ${String(p?.picture)} är inget filnamn bredvid listan (bokstäver, siffror, . _ -, .png eller .jpg).`);
      const at = mayLeave(path.join(folder, p.picture), root, within);
      if (!at.real || path.dirname(at.real) !== folder) throw new Halt(`${path.join(folder, p.picture)} ${at.why ?? 'ligger inte bredvid listan'}.`);
      return {...p, picture: p.picture, real: at.real};
    });
    return {name, folder, film: list.film, camera: list.camera, pictures};
  });
}

/**
 * What a run has used and has left: the run folder's minutes and dollars (its ledger), the day's dollars (the computer's
 * ledger, DAY_HOURS back), and leftUsd, the most this run's machine may cost: the less of the folder's and the day's.
 */
export type Left = {usedMin: number; usedUsd: number; leftMin: number; dayUsd: number; leftUsd: number};
export type Caps = {perHourMax: number; minutesMax: number; usdMax: number};
/**
 * From the ledgers to a booked machine, as one step under their lock (home: ledgerHome, where the computer's ledger and
 * the lock lie), so that two runs at once can neither both hire nor write over each other's rows: a machine the
 * computer's ledger has open stops the run (one at a time; stang closes it), the caps are counted, then hire() (the
 * account's list, the cards, the order), and the machine's row is written in both ledgers before the lock goes. hire()
 * gives the row, or null when nothing is hired (a dry run). A row that cannot be written has its machine destroyed again
 * (drop), and the run stops.
 */
export async function book(home: string, out: string, caps: Caps, hire: (left: Left) => Promise<Entry | null>, drop: (entry: Entry) => Promise<boolean> = async () => false): Promise<{entry: Entry | null; left: Left}> {
  return withLock(home, MACHINES, async () => {
    const all = readMachines(home), now = Date.now();
    const open = all.pods.filter(e => !e.ended);
    if (open.length) throw new Halt(`En maskin från det här verktyget är inte stängd i datorns liggare (${open.map(e => `${e.id}, ut-mappen ${e.ut}`).join('; ')}): stäng den först med stang <ut-mappen>.`);
    const dayUsd = all.pods.filter(e => now - Date.parse(e.created) < DAY_HOURS * 36e5).reduce((s, e) => s + usdOf(e), 0);
    mkdirSync(out, {recursive: true});
    const ledger = readLedger(out);
    const usedMin = ledger.pods.reduce((s, e) => s + minutesOf(e), 0), usedUsd = ledger.pods.reduce((s, e) => s + usdOf(e), 0);
    const left: Left = {usedMin, usedUsd, leftMin: caps.minutesMax - usedMin, dayUsd, leftUsd: Math.min(caps.usdMax - usedUsd, DAY_USD - dayUsd)};
    if (left.leftMin < 25) throw new Halt('Mindre än 25 minuter kvar av maskintiden: ingen ny maskin.');
    if (DAY_USD - dayUsd <= 0) throw new Halt(`Dygnets tak är nått: ${dayUsd.toFixed(3)} av ${DAY_USD} USD hos RunPod de senaste ${DAY_HOURS} timmarna (AGENTS.md, regel 1).`);
    if (left.leftUsd <= 0) throw new Halt(`Ut-mappens tak är nått: ${usedUsd.toFixed(3)} av ${caps.usdMax} USD.`);
    const entry = await hire(left);
    if (!entry) return {entry, left};
    try {
      all.pods.push({...entry, ut: path.resolve(out)}); saveMachines(home, all);
      ledger.pods.push(entry); saveLedger(out, ledger);
    } catch (error) {
      const gone = await drop(entry);
      throw new Halt(`Maskinen ${entry.id} kunde inte skrivas i liggaren (${code(error)})${gone ? ': den är förstörd igen.' : `, och den gick inte att förstöra: stäng den med stang ${out}, eller på RunPods sida.`}`);
    }
    return {entry, left};
  });
}

async function kor(argv: string[]) {
  const {named, plain} = options(argv);
  const [out, ...lists] = plain;
  const perHourMax = Number(named['hogst-per-timme'] ?? 0.35), minutesMax = Number(named.minuter ?? 90), usdMax = Number(named.tak ?? 3);
  const dry = 'torr' in named;
  if (!out || !lists.length) throw new Halt('Använd: kor <ut-mapp> <lista.json> [<lista.json> ...] (se överst i filen).');
  const work = plans(lists);
  if (new Set(work.map(w => w.name)).size !== work.length) throw new Halt('Två listor ligger i mappar med samma namn.');
  const count = work.reduce((s, w) => s + w.pictures.length, 0);
  const bytes = work.reduce((s, w) => s + w.pictures.reduce((t, p) => t + readFileSync(p.real).length, 0), 0);
  say(`Att skicka: ${work.map(w => `${w.name} (${w.film}, ${w.pictures.length} rutor)`).join(', ')}; ${count} rutor, ${(bytes / 1e6).toFixed(1)} MB.`);
  keys();
  if (!hfToken) throw new Halt('HF_TOKEN saknas i nyckelfilen; modellen är spärrad utan den.');
  const home = ledgerHome(CASINO);
  const before = await balance();
  say(`Saldo före: ${before ?? '?'} USD`);
  // From the ledgers until the machine's row is written: one step under their lock (book).
  const {entry, left} = await book(home, out, {perHourMax, minutesMax, usdMax}, async (left) => {
    let pod: any = null, card: {id: string; cloud: string; price: number} | null = null;
    const {usedMin, usedUsd, leftMin, leftUsd, dayUsd} = left;
    say(`Tidigare körningar i ut-mappen: ${usedMin.toFixed(1)} min, ${usedUsd.toFixed(3)} USD; dygnet på datorn: ${dayUsd.toFixed(3)} av ${DAY_USD} USD. Kvar: ${leftMin.toFixed(1)} min och ${leftUsd.toFixed(3)} USD.`);
    const existing = await pods();
    say(`Maskiner på kontot före: ${existing.length}${existing.length ? ' (rörs inte)' : ''}`);
    for (const p of existing) say(`  ${brief(p)}`);
    const mine = existing.filter(p => String(p.name).startsWith(NAME) && p.status !== 'TERMINATED');
    if (mine.length) throw new Halt(`En maskin från det här verktyget finns redan (${mine.map(p => p.id).join(', ')}): stäng den först med stang.`);

    // The cheapest NVIDIA card with at least 8 GB that has stock, in either cloud.
    const cards: {id: string; cloud: string; price: number; memory: number; stock: string}[] = [];
    for (const cloud of ['COMMUNITY', 'SECURE']) {
      const r = await api('GET', `/catalog/gpus?include=AVAILABILITY&product=POD&cloud=${cloud}&minCudaVersion=${CUDA}`);
      if (!r.ok) { say(`  korten i ${cloud}: ${r.status} ${r.text}`); continue; }
      for (const g of r.json?.gpus ?? []) {
        const price = g.price?.[cloud.toLowerCase()];
        if (g.manufacturer === 'NVIDIA' && g.memory >= 8 && g.memory <= 48 && g.availability && g.availability !== 'NONE' && price > 0 && price <= perHourMax)
          cards.push({id: g.id, cloud, price, memory: g.memory, stock: g.availability});
      }
    }
    cards.sort((a, b) => a.price - b.price || b.memory - a.memory);
    // (its whole time at its price within what is left of the folder's cap and of the day's)
    const affordable = cards.filter(c => c.price * leftMin / 60 <= leftUsd);
    say(`Kort som räcker, billigast först: ${affordable.slice(0, 8).map(c => `${c.id} ${c.cloud} ${c.price} USD/h ${c.memory} GB (${c.stock})`).join('; ') || 'inga'}`);
    if (!affordable.length) throw new Halt(`Inget NVIDIA-kort med minst 8 GB för högst ${perHourMax} USD i timmen har lediga maskiner just nu.`);
    // Measured 2026-11-27 on an RTX 3070: 2.3 minutes to start and set up, about a second to send a picture, 1.7 s to read one.
    const minutes = 2.5 + count * (1 + 1.7) / 60;
    say(`Skattat: ${minutes.toFixed(1)} min på ${affordable[0].id}, cirka ${(affordable[0].price * minutes / 60).toFixed(3)} USD.`);
    if (dry) { say('Torrkörning: ingen maskin hyrs.'); return null; }

    secret = randomBytes(24).toString('hex');
    const name = `${NAME}-${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12)}`;
    for (const c of affordable.slice(0, 8)) {
      const body = {
        name, image: IMAGE, gpu: {id: c.id, count: 1, minCudaVersion: CUDA, minRamPerGpu: 15}, cloud: c.cloud, disk: 40, ports: [`${PORT}/http`],
        env: {SAM_PROV_SECRET: secret, HF_TOKEN: hfToken, SAM_PROV_SERVER: readFileSync(SERVER).toString('base64'), MOMENTUM_ENABLED: '0',
              SAM_3D_BODY: '/work/sam-3d-body', TORCH_HOME: '/work/torch', PYTHONUNBUFFERED: '1', HF_HUB_DISABLE_TELEMETRY: '1'},
        entrypoint: ['bash', '-c'],
        cmd: ['mkdir -p /work && printf %s "$SAM_PROV_SERVER" | base64 -d > /work/sam_runpod.py && exec "$(command -v python3.11 || command -v python3)" -u /work/sam_runpod.py serve'],
      };
      let r: Answer;
      try { r = await api('POST', '/pods', body, 120000); }
      catch (e) {   // unknown whether it was made: look before anything else is tried
        await sleep(10000);
        pod = (await pods()).find(p => p.name === name) ?? null;
        if (pod) { card = c; break; }
        throw new Halt(`Beställningen av maskinen fick inget svar (${(e as Error).message}), och ingen maskin med namnet finns.`);
      }
      if (r.ok && r.json?.id) { pod = r.json; card = c; break; }
      say(`  ${c.id} (${c.cloud}) gick inte: ${r.status} ${r.text.slice(0, 200)}`);
      if ([401, 402, 403, 413, 422].includes(r.status)) break;
    }
    if (!pod || !card) throw new Halt('Ingen maskin gick att få.');
    return {id: String(pod.id), name, gpu: card.id, cloud: card.cloud, perHour: Number(pod.cost ?? card.price), created: new Date().toISOString()};
  }, async (e) => terminate(e.id));
  if (!entry) return;
  const began = Date.parse(entry.created), id = entry.id, perHour = entry.perHour;
  // Closed at the folder's time, or sooner where the machine's own price would pass what is left of the caps.
  const deadline = began + (Math.min(left.leftMin, left.leftUsd / perHour * 60) - 2) * 60000;
  const guard = spawn(process.execPath, [SELF, 'vakt', out, id, String(deadline)], {detached: true, stdio: 'ignore', windowsHide: true});
  guard.unref();
  const mins = () => `${((Date.now() - began) / 60000).toFixed(1)} min`;
  say(`Maskin ${id}: ${entry.gpu} (${entry.cloud}), ${perHour} USD/h. Stängs senast ${new Date(deadline).toLocaleTimeString('sv-SE')} (vakten: process ${guard.pid}).`);
  let closing: Promise<void> | null = null;
  // A machine that is not gone stays open in the ledgers: its minutes keep counting, and the next run waits for stang.
  const close = (how: string) => closing ??= (async () => {
    if (!await terminate(id)) { say(`VARNING: maskin ${id} gick inte att förstöra; kör stang ${out}.`); return; }
    try { const e = await closeMachine(home, out, id, how); say(`Maskin ${id} förstörd efter ${e?.minutes} min: cirka ${e?.usd} USD.`); }
    catch (error) { say(`Maskin ${id} är förstörd, men liggaren kunde inte skrivas (${error instanceof Error ? error.message : String(error)}): kör stang ${out}.`); }
  })();
  const timer = setTimeout(() => { say('Tiden är slut: maskinen stängs.'); void close('tiden slut').finally(() => process.exit(3)); }, deadline - Date.now());
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => { void close('avbruten').finally(() => process.exit(130)); });

  try {
    if (perHour > perHourMax) throw new Halt(`Maskinen kostar ${perHour} USD/h, mer än ${perHourMax}.`);
    // 1. The machine up.
    let last = '';
    for (;;) {
      const r = await api('GET', `/pods/${id}`);
      const status = r.json?.status ?? `http ${r.status}`;
      if (status !== last) { say(`${mins()} maskinen: ${status}`); last = status; }
      if (status === 'RUNNING') break;
      if (status === 'TERMINATED' || status === 'ERROR') throw new Halt(`Maskinen: ${status}.`);
      if (Date.now() - began > 25 * 60000) throw new Halt('Maskinen kom inte igång på 25 minuter.');
      await sleep(10000);
    }
    // 2. The model set up.
    const base = `https://${id}-${PORT}.proxy.runpod.net`;
    const call = (method: string, route: string, body?: BodyInit, kind?: string) =>
      fetch(base + route, {method, body, headers: {'X-Sam-Prov': secret, ...(kind ? {'Content-Type': kind} : {})}, signal: AbortSignal.timeout(95000)});
    let stage = '', state: any = null;
    for (;;) {
      state = null;
      try { const r = await call('GET', '/status'); if (r.status === 200) state = await r.json(); } catch { /* not up yet */ }
      if (state && state.stage !== stage) { say(`${mins()} igångsättningen: ${state.stage}`); stage = state.stage; }
      if (state?.stage === 'ready') break;
      if (state?.stage === 'failed') { say(state.log); throw new Halt(`Igångsättningen föll: ${state.failed}`); }
      if (Date.now() - began > 50 * 60000) { if (state) say(state.log); throw new Halt('Modellen var inte på plats efter 50 minuter.'); }
      await sleep(15000);
    }
    say(String(state.log).split('\n').filter((l: string) => !/^\s*(Requirement already|Collecting|Downloading|Using cached|Installing|Attempting|Found existing|Uninstalling|Successfully uninstalled)/.test(l)).slice(-14).join('\n'));
    // 3. Each list's pictures over (named after the list, so that two lists cannot clash), then its reading, and the answer home.
    const send = async (body: Buffer, as: string) => {
      const r = await call('PUT', `/in/${as}`, body, 'application/octet-stream');
      if (!r.ok) throw new Halt(`Uppladdningen av ${as}: ${r.status}`);
    };
    for (const w of work) {
      for (const p of w.pictures) await send(readFileSync(p.real), `${w.name}-${p.picture}`);
      // (the list as the machine reads it: the picture's name, time and box, never a path of this computer)
      await send(Buffer.from(JSON.stringify({film: w.film, camera: w.camera, pictures: w.pictures.map(p => ({picture: p.picture, t: p.t, box: p.box, file: `${w.name}-${p.picture}`}))})), `${w.name}.json`);
      say(`${mins()} uppe: ${w.name}, ${w.pictures.length} rutor`);
      const r = await call('POST', '/job', JSON.stringify({cmd: ['PYTHON', '-I', '-B', '/work/sam_runpod.py', 'las', `/work/out/${w.name}`, `/work/in/${w.name}.json`]}), 'application/json');
      if (!r.ok) throw new Halt(`Läsningen startade inte: ${r.status}`);
      const {job: key} = await r.json() as {job: string};
      let from = 0;
      for (;;) {
        await sleep(5000);
        let j: any;
        try { const q = await call('GET', `/job/${key}?from=${from}`); if (!q.ok) continue; j = await q.json(); } catch { continue; }
        if (j.log) { process.stdout.write(hide(j.log)); from = j.size; }
        if (j.done) { if (j.code !== 0) throw new Halt(`Läsningen av ${w.name} slutade med ${j.code}.`); break; }
        if (Date.now() > deadline - 3 * 60000) throw new Halt('Tiden räcker inte för läsningen.');
      }
      const got = await call('GET', `/out/${w.name}/sam.json`);
      if (!got.ok) throw new Halt(`Svaret för ${w.name} kom inte hem: ${got.status}`);
      writeFileSync(path.join(out, `${w.name}.json`), await got.text());
      say(`${mins()} ${path.join(out, `${w.name}.json`)}`);
    }
  } finally {
    clearTimeout(timer);
    await close('klar');
    try {
      const left = (await pods()).filter(p => String(p.name).startsWith(NAME) && p.status !== 'TERMINATED');
      say(left.length ? `VARNING: kvar från det här verktyget: ${left.map(brief).join('; ')}` : 'Ingen maskin från det här verktyget finns kvar på kontot.');
      const after = await balance();
      say(`Saldo efter: ${after ?? '?'} USD${before != null && after != null ? ` (skillnad ${(before - after).toFixed(4)} USD; saldot kan släpa)` : ''}`);
      const bill = await api('GET', `/billing/pods?podId=${id}&bucketSize=hour&lastN=3`);
      if (bill.ok) say(`Fakturerat för maskinen hittills: ${bill.json?.metadata?.totals?.totalAmount ?? '?'} USD (kan släpa)`);
    } catch (e) { say(`Efterkontrollen: ${(e as Error).message}`); }
  }
}

/**
 * Beside a run: sleeps until the run's deadline and destroys its machine if it is still there. A machine that is gone
 * (destroyed by the run, by stang or at RunPod) is closed in the ledgers; one the run closed already stays as it is.
 */
async function vakt(out: string, id: string, deadline: number) {
  const home = ledgerHome(CASINO);
  while (Date.now() < deadline) {
    await sleep(Math.min(30000, Math.max(1000, deadline - Date.now())));
    try {
      const r = await api('GET', `/pods/${id}`);
      if (r.status === 404 || r.json?.status === 'TERMINATED') { await closeMachine(home, out, id, 'borta'); return; }
    } catch { /* the account did not answer: keep watching */ }
  }
  if (await terminate(id)) await closeMachine(home, out, id, 'vakten');
}

/** Destroys every machine of the run folder that is still there (its ledger, and the computer's rows for it), and closes the gone ones in the ledgers. */
async function stang(out: string) {
  const home = ledgerHome(CASINO), dir = path.resolve(out);
  const rows = [...readLedger(out).pods, ...readMachines(home).pods.filter(m => m.ut === dir)].filter((e, i, all) => all.findIndex(x => x.id === e.id) === i);
  const live = new Map((await pods()).map(p => [p.id, p]));
  for (const e of rows) {
    const p = live.get(e.id);
    if (p && p.status !== 'TERMINATED') {
      say(`Stänger ${brief(p)}`);
      if (!await terminate(e.id)) { say('  gick inte: den står öppen i liggaren, och nästa körning väntar på den'); continue; }
      say('  förstörd');
    }
    await closeMachine(home, out, e.id, 'stang');
  }
  const all = readMachines(home).pods.filter(m => m.ut === dir);
  say(`Liggaren för ${out}: ${all.map(e => `${e.id} ${e.gpu} ${e.ended ? `${e.minutes} min ${e.usd} USD` : 'ÖPPEN'}`).join('; ') || 'tom'}`);
}

// (run as a command; a test imports plans without starting anything)
if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  const [command, ...rest] = process.argv.slice(2);
  try {
    if (command === 'lista') await lista();
    else if (command === 'kor') await kor(rest);
    else if (command === 'stang') await stang(rest[0]);
    else if (command === 'vakt') await vakt(rest[0], rest[1], Number(rest[2]));
    else throw new Halt('Använd: lista, kor, stang (se överst i filen).');
    process.exit(0);
  } catch (e) {
    // (a refusal in words: the tool's own, or the lock's and the ledger home's, StoreError)
    console.error(hide(e instanceof Halt || e instanceof StoreError ? e.message : `${(e as Error).stack ?? e}`));
    process.exit(1);
  }
}
