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
// The keys are read from the key file in the repository's root (RUNPOD_API_KEY, HF_TOKEN) by filmen/runpod.ts and are
// never printed, logged or written: every line printed goes through its hide(). HF_TOKEN goes to the hired machine as an
// environment variable, since the model's checkpoint is gated; the machine is destroyed afterwards. The machine's own
// service answers only calls that carry a secret made for the run.
//
// Money and time are filmen/runpod.ts's, shared with every tool that hires there: the run folder's ledger
// (<ut-mapp>/liggare.json, all its runs together at most --minuter (90) of machine time and --tak (3) USD), the
// computer's ledger with the day's cap and one machine at a time, the lock, the guard process and the closing; and
// Jakob's switch (filmen/fullmakt.json, runpod: enabled false hires nothing, maxPerHour is the most an hour may cost).
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ledgerHome} from '../../filmen/liggare.ts';
import {Halt, DAY_USD, afterwards, api, balance, book, brief, closer, deadlineFor, hide, keyValue, lista, order, pods, remember, say, stang, startGuard, terminate, type Answer} from '../../filmen/runpod.ts';
import {mayLeave} from '../../lagret/may-leave.ts';
import {StoreError} from '../../lagret/write-lock.ts';

const SELF = fileURLToPath(import.meta.url), HERE = path.dirname(SELF), CASINO = path.resolve(HERE, '..', '..');
const SERVER = path.join(HERE, 'sam_runpod.py');
const LIVE_FILM = 'kalla.mp4';   // the live table's film (data/kalla.json): its frames stay on this computer
/** Where a list of frames to send may lie, and where a film of our own lies (the doll's recordings, a trial's film, a proof's, a person's doll film), from the repo root. */
const LISTS = ['slask'], OWN_FILMS = ['dockan/inspelningar', 'slask', 'domen/prov', 'personen/korningar'];
/** A picture of a list: a file name as sam_runpod.py rutor writes it (t0000100.png), nothing that names a folder. */
const PICTURE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:png|jpg)$/;
// PyTorch's own small image (3.4 GB): Python 3.11 as sam-3d-body's INSTALL.md asks, and PyTorch 2.7.1, the least DINOv3 asks.
const IMAGE = 'pytorch/pytorch:2.7.1-cuda12.6-cudnn9-runtime', CUDA = '12.6';
const NAME = 'casino-sam-prov';
const PORT = 8000;

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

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
  const hfToken = keyValue('HF_TOKEN');
  if (!hfToken) throw new Halt('HF_TOKEN saknas i nyckelfilen; modellen är spärrad utan den.');
  const home = ledgerHome(CASINO);
  const before = await balance();
  say(`Saldo före: ${before ?? '?'} USD`);
  let secret = '';
  // From the ledgers until the machine's row is written: one step under their lock (book).
  const {entry, left} = await book(home, out, {perHourMax, minutesMax, usdMax}, async (left) => {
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
      const r: Answer = await api('GET', `/catalog/gpus?include=AVAILABILITY&product=POD&cloud=${cloud}&minCudaVersion=${CUDA}`);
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
    remember(secret);
    const name = `${NAME}-${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12)}`;
    const tries = affordable.slice(0, 8).map(c => ({label: `${c.id} (${c.cloud})`, body: {
      name, image: IMAGE, gpu: {id: c.id, count: 1, minCudaVersion: CUDA, minRamPerGpu: 15}, cloud: c.cloud, disk: 40, ports: [`${PORT}/http`],
      env: {SAM_PROV_SECRET: secret, HF_TOKEN: hfToken, SAM_PROV_SERVER: readFileSync(SERVER).toString('base64'), MOMENTUM_ENABLED: '0',
            SAM_3D_BODY: '/work/sam-3d-body', TORCH_HOME: '/work/torch', PYTHONUNBUFFERED: '1', HF_HUB_DISABLE_TELEMETRY: '1'},
      entrypoint: ['bash', '-c'],
      cmd: ['mkdir -p /work && printf %s "$SAM_PROV_SERVER" | base64 -d > /work/sam_runpod.py && exec "$(command -v python3.11 || command -v python3)" -u /work/sam_runpod.py serve'],
    }}));
    const got = await order(name, tries);
    if (!got) throw new Halt('Ingen maskin gick att få.');
    const card = affordable[got.at];
    return {id: String(got.pod.id), name, gpu: card.id, cloud: card.cloud, perHour: Number(got.pod.cost ?? card.price), created: new Date().toISOString()};
  }, async (e) => terminate(e.id));
  if (!entry) return;
  const began = Date.parse(entry.created), id = entry.id, perHour = entry.perHour;
  const deadline = deadlineFor(began, left, perHour);
  const guard = startGuard(out, id, deadline);
  const mins = () => `${((Date.now() - began) / 60000).toFixed(1)} min`;
  say(`Maskin ${id}: ${entry.gpu} (${entry.cloud}), ${perHour} USD/h. Stängs senast ${new Date(deadline).toLocaleTimeString('sv-SE')} (vakten: process ${guard}).`);
  const close = closer(home, out, id, `stang ${out}`);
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
    await afterwards(id, NAME, before);
  }
}

// (run as a command; a test imports plans without starting anything)
if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  const [command, ...rest] = process.argv.slice(2);
  try {
    if (command === 'lista') await lista();
    else if (command === 'kor') await kor(rest);
    else if (command === 'stang') await stang(rest[0]);
    else throw new Halt('Använd: lista, kor, stang (se överst i filen).');
    process.exit(0);
  } catch (e) {
    // (a refusal in words: the tool's own, or the lock's and the ledger home's, StoreError)
    console.error(hide(e instanceof Halt || e instanceof StoreError ? e.message : `${(e as Error).stack ?? e}`));
    process.exit(1);
  }
}
