// Brings one film of a doll into the repo's media and the register of rendered reference films, so that an order can name it
// (node tools/order-new.ts … --reference <id>), and a person's guidance picture made of its first frame beside it:
//   node tools/doll-reference-put.ts <film.mp4> --id <id> --from READY-C --to P5.C1 [--shape ROUND_TRIP] [--doll grund]
//                                    [--lays RH|LH] [--motion ../dockan/rorelser/<file>.json] [--note "<text>"]
//                                    [--kamera kameran|plats-1] [--dry]
//   node tools/doll-reference-put.ts --id <id> --person <name> --styrbild <picture.png> --utseende "<his look in the text's words>"
//                                    [--om "<how the picture was made>"] [--dry]
// A film is read where it lies, such as the editor's recording in ../dockan/inspelningar/ (its receipt is the editor's state,
// which says the doll). It is copied to assets/references/docka/<id>/source.mp4 with a receipt.json of its hash, and the film
// gets one entry in data/rendered-references.json. An id is never used twice: a film made again gets a new id. The film is
// the standard's picture (standarden/standard.ts bild, 1728 × 972). --kamera: which of the standard's cameras it is taken through
// (its own, "kameran", the default, or a seat's, "plats-1" for the seat nearest the shoe).
// --person: a guidance picture for a person (a styrbild: the film's first frame made into him, in the film's picture), copied
// beside the film as styrbild-<person>.png and named in its entry with his look in the words the text says it with
// (src/order-prompts.ts personPrompt); his trial over the film is then node tools/order-new.ts --person <name> … --reference <id>.
// A film whose motion is read off a real deal (the motion file's made.way "read", or a chain of such cycles) gets fromDeal,
// the deal it is read off: an order with it as its reference film is another way of making a film than one with a built
// cycle (src/order-ways.ts), and that way is tried with a pilot of its own.
import {copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {STANDARD} from '../../standarden/standard.ts';
import {replaceText, withLock} from './write-lock.ts';
import {PERSONDOCKOR} from '../../dockan/kropp/persondockor.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const id = flag('--id'), dry = args.includes('--dry'), person = flag('--person');
const sha = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
type Films = {films: Record<string, unknown>[]};
const register = 'data/rendered-references.json', reg = JSON.parse(readFileSync(register, 'utf8')) as Films;
/**
 * Changes the register as it lies at that moment, under the lock every writer of it takes (tools/write-lock.ts;
 * tools/lager-remove.ts takes a row out when a film is deleted): what was read at the start is only for the checks.
 */
const write = (change: (now: Films) => void) => withLock(process.cwd(), register, async () => {
  const text = readFileSync(register, 'utf8'), now = JSON.parse(text) as Films;
  change(now);
  if (!(await replaceText(register, JSON.stringify(now, null, 2) + '\n', text))) throw Error(`${register} ändrades under tiden; kör igen.`);
});
const sizeOf = (file: string) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', file], {encoding: 'utf8'})).streams[0] as {width: number; height: number};

if (person) {
  // ── A person's guidance picture beside a film that is registered ──────────
  const picture = flag('--styrbild'), look = flag('--utseende')?.trim(), how = flag('--om')?.trim();
  if (!id || !picture || !look) throw Error('Använd: node tools/doll-reference-put.ts --id <film> --person <namn> --styrbild <bild.png> --utseende "<hans utseende i textens ord>" [--om "<hur bilden gjordes>"] [--dry]');
  if (!/^[a-z0-9]+$/.test(person)) throw Error(`${person}: en person skrivs med små bokstäver och siffror (anna).`);
  const entry = reg.films.find(f => f.id === id) as {id: string; styrbilder?: Record<string, unknown>} | undefined;
  if (!entry) throw Error(`${id} finns inte i ${register}: för in filmen först.`);
  if (!/\.png$/i.test(picture) || !existsSync(picture)) throw Error(`${picture} är ingen PNG som finns.`);
  if (look.length > 300) throw Error('Utseendet är högst 300 tecken: det står i texten till filmmodellen.');
  const folder = `assets/references/docka/${id}`, name = `styrbild-${person}.png`, to = `${folder}/${name}`;
  if (entry.styrbilder?.[person] || existsSync(to)) throw Error(`${id} har redan en styrbild för ${person} (${to}): en ny styrbild hör till en ny film, eller ta bort den gamla raden och filen först.`);
  // The film's first frame made into him: in the film's own picture, or it is a picture of another camera.
  const frame = STANDARD.bild, size = sizeOf(picture);
  if (size.width !== frame.width || size.height !== frame.height) throw Error(`${picture} är ${size.width} × ${size.height}, inte filmens ${frame.width} × ${frame.height} (${STANDARD.namn}): en styrbild görs i filmens bildutsnitt.`);
  const styrbild = {path: to, sha256: sha(picture), width: size.width, height: size.height, look, ...(how ? {from: how} : {})};
  if (dry) { console.log(JSON.stringify({written: false, film: id, person, styrbild}, null, 2)); process.exit(0); }
  mkdirSync(folder, {recursive: true});
  copyFileSync(picture, to);
  if (sha(to) !== styrbild.sha256) throw Error(`${to} blev inte bilden som lästes.`);
  const receiptFile = `${folder}/receipt.json`;
  if (existsSync(receiptFile)) { const receipt = JSON.parse(readFileSync(receiptFile, 'utf8')); receipt.files = {...(receipt.files ?? {}), [name]: {from: path.relative(process.cwd(), path.resolve(picture)).split(path.sep).join('/'), sha256: styrbild.sha256}}; writeFileSync(receiptFile, JSON.stringify(receipt, null, 2) + '\n'); }
  await write(now => {
    const kept = now.films.find(f => f.id === id) as {styrbilder?: Record<string, unknown>} | undefined;
    if (!kept) throw Error(`${id} togs bort ur ${register} under tiden.`);
    if (kept.styrbilder?.[person]) throw Error(`${id} fick en styrbild för ${person} under tiden.`);
    kept.styrbilder = {...(kept.styrbilder ?? {}), [person]: styrbild};
  });
  console.log(JSON.stringify({written: true, film: id, person, styrbild}, null, 2));
  process.exit(0);
}

// ── A film ──────────────────────────────────────────────────────────────────
const run = args[0], edge = flag('--from') && flag('--to') ? `${flag('--from')}>${flag('--to')}` : undefined, shape = flag('--shape'), doll = flag('--doll'), lays = flag('--lays') ?? 'RH', motion = flag('--motion'), note = flag('--note');
if (!run || run.startsWith('--') || !id || !edge) throw Error('Använd: node tools/doll-reference-put.ts <film.mp4> --id <id> --from READY-C --to P5.C1 [--shape ROUND_TRIP] [--doll grund] [--lays RH|LH] [--motion <fil>] [--note "<text>"] [--kamera kameran|plats-1] [--dry]');
if (!/^docka-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw Error(`${id}: ett id börjar med docka- och har små bokstäver, siffror och bindestreck.`);
if (shape && shape !== 'ROUND_TRIP') throw Error('--shape är ROUND_TRIP eller utelämnas.');
const camera = flag('--kamera') ?? 'kameran';
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(camera)) throw Error(`--kamera ${camera}: ett ord som editorns (kameran, plats-1).`);
// (--doll: en docka som finns, grunddockan eller en persons, innan något skrivs: en film på en docka som inte finns syns aldrig i Karta)
const DOCKOR = [...STANDARD.dockor, ...Object.keys(PERSONDOCKOR)];
if (doll !== undefined && !DOCKOR.includes(doll)) throw Error(`--doll ${doll}: ingen docka heter så. Dockorna är ${DOCKOR.join(', ')}.`);

if (reg.films.some(f => f.id === id)) throw Error(`${id} finns redan i ${register}: en film som görs om får ett nytt id.`);
const to = `assets/references/docka/${id}`;
if (existsSync(to)) throw Error(`${to} finns redan.`);
// The film is read where it lies.
const film = run;
if (!/\.mp4$/i.test(film) || !existsSync(film) || !statSync(film).isFile()) throw Error(`${film} är ingen film som finns.`);

const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames', '-of', 'json', film], {encoding: 'utf8'})).streams[0];
const [n, d] = String(probe.r_frame_rate).split('/').map(Number), fps = n / (d || 1), frames = Number(probe.nb_read_frames), seconds = Math.round((frames / fps) * 1000) / 1000;
// The film is the standard's picture, or it was taken through another camera than its.
const frame = STANDARD.bild;
if (probe.width !== frame.width || probe.height !== frame.height) throw Error(`${film} är ${probe.width} × ${probe.height}, inte ${STANDARD.namn.toLowerCase()}s ${frame.width} × ${frame.height}.`);
const files: Record<string, {from: string; sha256: string}> = {'source.mp4': {from: path.relative(process.cwd(), path.resolve(film)).split(path.sep).join('/'), sha256: sha(film)}};
/** The deal a motion file is read off: its own film where it was made by reading, else the first read cycle of a chain. */
const readOff = (file: string): string | null => {
  if (!existsSync(file)) return null;
  const m = JSON.parse(readFileSync(file, 'utf8')) as {film?: string; made?: {way?: string; cycles?: string[]}};
  if (m.made?.way === 'read') return m.film ?? null;
  return (m.made?.cycles ?? []).map(readOff).find(Boolean) ?? null;
};
const fromDeal = motion ? readOff(motion) : null;
const where = {camera};
const receipt = {id, sourceRun: path.basename(run), files, video: {width: probe.width, height: probe.height, fps, frames, seconds}, edge, lays, ...(doll ? {doll} : {}), state: 'kandidat', ...(shape ? {shape} : {}),
  ...(motion ? {motion: {path: motion, sha256: sha(motion), ...(doll ? {doll} : {})}} : {}), ...(note ? {note} : {}), ...where, copiedAt: new Date().toISOString(), copiedBy: 'huvudagenten, tools/doll-reference-put.ts'};
const entry = {id, edge, path: `${to}/source.mp4`, sha256: files['source.mp4'].sha256, seconds, ...(fromDeal ? {fromDeal} : {}), lays, ...(shape ? {shape} : {}), check: null, ...(doll ? {doll} : {}), ...where};
if (dry) { console.log(JSON.stringify({written: false, entry, receipt}, null, 2)); process.exit(0); }
mkdirSync(to, {recursive: true});
copyFileSync(film, path.join(to, 'source.mp4'));
writeFileSync(path.join(to, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
await write(now => {
  if (now.films.some(f => f.id === id)) throw Error(`${id} kom in i ${register} under tiden: en film som görs om får ett nytt id.`);
  now.films.push(entry);
});
console.log(JSON.stringify({written: true, entry}, null, 2));
