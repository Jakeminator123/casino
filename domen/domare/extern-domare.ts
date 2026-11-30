// The external judge (the skill doma): a second, independent eye from another maker's model, beside the judge on this
// computer. It sends a proof's material (the sheets and close-ups domen/domare/underlag.ts made, shrunk) and the
// checklist with the owner's words (read from .claude/skills/doma/SKILL.md, so that it stands in one place) to
// OpenAI's model for images, and gets back a verdict in the judge's own form. A paid call, on Jakob's word (2026-11-27:
// "ja kör openai_api_key som jag lagt i roten nu"); every call is booked in .runtime/extern-domare/liggare.jsonl.
//   node domen/domare/extern-domare.ts <provmapp> [--bilder a.png,b.png] [--torr]
// <provmapp> is domen/prov/<namn> or a slask proof's prov/ folder; its material must lie in
// slask/domen/domare/<namn>/. --bilder names files (in the proof or the material) instead of the choice
// made here; --torr shows what would be sent and what it would cost, and sends nothing.
// What may be sent: pictures of dolls and of made-up persons only. Never a file under live-bj/ (the film of real dealers
// and everything with frames from it, also the frames cut into slask/live-bj/) or private/ (his own photos), never a
// key, never a path (only file names), and never his name: the words sent call him "ägaren". Where a file lies is
// decided by its real path on the disk (lagret/may-leave.ts), before anything of it is read: the proof's folder must
// really lie under domen/prov/ or slask/, and every picture and text really in that folder or in the proof's material,
// so that no link, junction, hard link or `..` leads to a frame of the film. The key is read by this script from the
// environment or the repo root's .env.local, and is never printed.
// Caps: at most MAX_PROOF dollars per proof and MAX_NIGHT dollars in all within NIGHT_HOURS, counted from the ledger;
// a call whose worst case would pass a cap is not made. The check and the booking are one step under a lock
// (lagret/write-lock.ts), so that two runs at once cannot both pass a cap: a run books its worst case before it calls
// (a row with `reserverad`), and the row with what the call cost takes its place (`reservation`). A run that never got
// an answer leaves its worst case standing for NIGHT_HOURS: whether it was charged is not known. So does an answer whose
// usage cannot be read (cut off, not JSON, or a whole answer that does not say it): it is booked at its worst case.
// A paid verdict is never lost to a half write: extern-dom.json and proof.json are each written to a temporary file that
// is renamed into place (lagret/write-lock.ts replaceFileSync), the verdict is always printed, and a file that could not be
// written is named, with exit code 5.
import {existsSync, readFileSync, readdirSync, mkdirSync, appendFileSync, statSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {mayLeave, reallyUnder} from '../../lagret/may-leave.ts';
import {replaceFileSync, withLock} from '../../lagret/write-lock.ts';

export const MODEL = 'gpt-6.2-astra';   // OpenAI's flagship, text and images in (developers.openai.com/api/docs/models, read 2026-11-27)
// Dollars per token, standard tier, short context (the pricing page, read 2026-11-27): input $8 per million, cache writes
// $10, cached input $0.40, output $40. Input is counted at the cache-write rate, the higher, so that the cost is never low.
export const PRICE = {input: 10 / 1e6, cached: 0.4 / 1e6, output: 40 / 1e6};
export const MAX_PROOF = 0.5, MAX_NIGHT = 5, NIGHT_HOURS = 12;
const MAX_IMAGES = 6, LONG_SIDE = 1600, MAX_OUTPUT = 6000;
/** The repo root, from this file's own place (domen/domare/): the ledger and the material are counted from it. */
const SELF = fileURLToPath(import.meta.url), REPO = path.resolve(path.dirname(SELF), '../..');
const ledgerFile = (root: string) => path.join(root, '.runtime', 'extern-domare', 'liggare.jsonl');

/** Where a proof's folder may lie, from the repo root: a proof for him, or a proof being made in the slask. */
export const PROOFS = ['domen/prov', 'slask'] as const;
/** The lock the caps are checked and booked under (lagret/write-lock.ts), as a register's name. */
const LEDGER_LOCK = '.runtime/extern-domare/liggare.jsonl';

/**
 * Why a file is refused, or null: it must really lie (lagret/may-leave.ts: its real path, one name on the disk) under one
 * of the folders `under` of the repo, and never under live-bj/ or private/. A run narrows `under` to the proof's own
 * folder and its material.
 */
export const refused = (file: string, root: string = REPO, under: readonly string[] = PROOFS): string | null => mayLeave(file, root, under).why;

/** The words sent never carry his name or a path. */
export const scrub = (text: string) => text.replace(/Jakobs/g, 'ägarens').replace(/Jakob/g, 'ägaren').replace(/[A-Za-z]:\\[^\s)]*/g, '').replace(/\/(?:Users|home)\/[^\s)]*/g, '');

/** The checklist: the skill's section on what he fails, in its own words. */
function checklist(root: string): string {
  const skill = readFileSync(path.join(root, '.claude', 'skills', 'doma', 'SKILL.md'), 'utf8');
  const head = '## Vad Jakob fäller på', at = skill.indexOf(head);
  if (at < 0) throw new Error('Skillen doma saknar avsnittet "Vad Jakob fäller på".');
  const end = skill.indexOf('\n## ', at + head.length);
  return scrub(skill.slice(at, end < 0 ? undefined : end).trim());
}

/** A row of the ledger. reserverad: a run's worst case, booked before its call (its id); reservation: the row of what that call cost, which takes the booked row's place. */
type Entry = {tid: string; prov: string; modell: string; filer: string[]; input: number; cached: number; output: number; reasoning: number; kostnad: number; dom?: string; reserverad?: string; reservation?: string};
const ledger = (root: string): Entry[] => existsSync(ledgerFile(root)) ? readFileSync(ledgerFile(root), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
/** The rows that count against the caps: those within NIGHT_HOURS, a booked worst case only while its call has no row of its own. */
export function counted(rows: Entry[], now: number): Entry[] {
  const answered = new Set(rows.map((r) => r.reservation).filter(Boolean));
  return rows.filter((r) => now - Date.parse(r.tid) < NIGHT_HOURS * 36e5 && !(r.reserverad && answered.has(r.reserverad)));
}

/** The pictures to send, best first: per film the face over time, a sheet from the middle and the hands; then the proof's own pictures. */
function choose(proofDir: string, material: string): string[] {
  const out: string[] = [];
  const films = existsSync(material) ? readdirSync(material).filter((d) => statSync(path.join(material, d)).isDirectory() && existsSync(path.join(material, d, 'titta-har.txt'))).sort() : [];
  const perFilm = films.map((f) => {
    const d = path.join(material, f);
    const sheets = readdirSync(d).filter((n) => /^blad-\d+\.png$/.test(n)).sort();
    // the last panel: where films lie side by side, the doll (the source) comes first and the result last
    const dels = readdirSync(d).filter((n) => /^del-\d+$/.test(n)).sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)));
    const del1 = path.join(d, dels.at(-1) ?? 'del-1');
    const has = (n: string) => existsSync(path.join(del1, n)) ? [path.join(del1, n)] : [];
    return [...has('ansiktet-over-tiden.png'), ...(sheets.length ? [path.join(d, sheets[Math.floor(sheets.length / 2)])] : []), ...has('narbild-hogerhanden-01.png'), ...has('narbild-vansterhanden-01.png')];
  });
  for (let k = 0; out.length < MAX_IMAGES && perFilm.some((l) => l.length > k); k++) for (const l of perFilm) if (l[k] && out.length < MAX_IMAGES) out.push(l[k]);
  // the proof's own pictures, spread over the whole proof when they do not all fit: the last ones are often the
  // decisive ones (dealerns-handled: the wrist at the table was picture 7 and 8, and a first-six choice missed it)
  const own = readdirSync(proofDir).filter((n) => /\.(png|jpg)$/.test(n)).sort().map((n) => path.join(proofDir, n));
  const room = MAX_IMAGES - out.length;
  const picked = own.length <= room ? own : Array.from({length: room}, (_, k) => own[Math.round(k * (own.length - 1) / Math.max(1, room - 1))]);
  for (const p of new Set(picked)) out.push(p);
  return out;
}

const describe = (file: string) => {
  const n = path.basename(file);
  if (n === 'ansiktet-over-tiden.png') return 'ansiktet vid 0, 25, 50, 75 och 100 % av filmen (rutnumret i hörnet); del-k är den k:te filmen där flera ligger bredvid varandra';
  if (/^blad-/.test(n)) return 'blad med var tredje ruta i hel bild (rutnummer och sekund ovanför varje ruta)';
  if (/^narbild-/.test(n)) return `närbild av ${n.includes('hoger') ? 'figurens högra hand' : n.includes('vanster') ? 'figurens vänstra hand' : 'ansiktet'}, varannan ruta (röd ram: ett ryck; orange: fingrar med fel längd; blå: handen hittas inte)`;
  return 'provets egen bild';
};

/** What a run is given instead of the real thing, for the tests: another repo root, a made-up net, a key and a clock. */
export type Io = {root?: string; fetch?: typeof fetch; key?: string; now?: () => number; say?: (line: string) => void; err?: (line: string) => void};

/** One run: the proof's pictures to the external judge, and its verdict into the proof. Returns the exit code (0: a verdict, or a dry run). */
export async function judge(target: string | undefined, o: {bilder?: string[]; dry?: boolean} & Io = {}): Promise<number> {
  const CASINO = o.root ?? REPO, fetch = o.fetch ?? globalThis.fetch, now = o.now ?? Date.now, dry = !!o.dry;
  const console = {log: o.say ?? globalThis.console.log, error: o.err ?? globalThis.console.error};
  const LEDGER = ledgerFile(CASINO);
  if (!target || !existsSync(target)) { console.error('node domen/domare/extern-domare.ts <provmapp> [--bilder a.png,b.png] [--torr]'); return 2; }
  // Where everything really lies, before anything is read: the proof's folder, then its material, then each file.
  const proofAt = reallyUnder(target, CASINO, PROOFS);
  if (!proofAt.real) { console.error(`Vägrar provmappen ${path.basename(path.resolve(target))}: den ${proofAt.why}.`); return 2; }
  const proofDir = proofAt.real;
  const name = path.basename(proofDir) === 'prov' ? path.basename(path.dirname(proofDir)) : path.basename(proofDir);
  const MATERIAL = `slask/domen/domare/${name}`;
  let material = path.join(CASINO, MATERIAL);
  if (existsSync(material)) {
    const at = reallyUnder(material, CASINO, ['slask']);
    if (!at.real) { console.error(`Vägrar underlaget ${MATERIAL}: det ${at.why}.`); return 2; }
    material = at.real;
  }
  // A file is sent only from the proof's own folder or its material, by its real path (the one that is then read).
  const under = [proofAt.rel, MATERIAL];
  const sendable = (f: string): string | null => {
    const ok = mayLeave(f, CASINO, under);
    if (!ok.real) console.error(`Vägrar ${path.basename(f)}: den ${ok.why}.`);
    return ok.real;
  };
  const files: string[] = [];
  for (const f of o.bilder ? o.bilder.map((n) => [path.join(proofDir, n), path.join(material, n)].find(existsSync) ?? n) : choose(proofDir, material)) {
    const real = sendable(f);
    if (!real) return 2;
    files.push(real);
  }
  if (!files.length) { console.error(`Inget underlag: kör först node domen/domare/underlag.ts ${target}`); return 2; }

  // The texts that go with the pictures (the proof's title, the measures of each film) are held to the same rule.
  let proofFile: string | null = null;
  if (existsSync(path.join(proofDir, 'proof.json'))) { proofFile = sendable(path.join(proofDir, 'proof.json')); if (!proofFile) return 2; }
  const info = proofFile ? JSON.parse(readFileSync(proofFile, 'utf8')) : {};
  const texts: string[] = [];
  for (const d of existsSync(material) ? readdirSync(material).filter((d) => existsSync(path.join(material, d, 'titta-har.txt'))) : []) {
    const real = sendable(path.join(material, d, 'titta-har.txt'));
    if (!real) return 2;
    texts.push(scrub(readFileSync(real, 'utf8')).split('\n').filter((l) => /^(Underlag|DEL|  Darr|  Ansiktets|    slutet|  Blicken|  Hög|  Vän)/.test(l)).join('\n'));
  }
  const measures = texts.join('\n\n').slice(0, 6000);
  const images = await Promise.all(files.map(async (f) => {
    const img = sharp(f).resize({width: LONG_SIDE, height: LONG_SIDE, fit: 'inside', withoutEnlargement: true}).jpeg({quality: 85});
    const {data, info: meta} = await img.toBuffer({resolveWithObject: true});
    // its name relative to the material or the proof, never a whole path
    const from = path.relative(material, f).startsWith('..') ? proofDir : material;
    return {name: path.relative(from, f).split(path.sep).join('/'), what: describe(f), data, w: meta.width, h: meta.height};
  }));
  const prompt = [
    'Du är en oberoende domare som dömer bilder och filmer av en blackjackdealer i ägarens ställe: en 3D-docka, eller en framställd person (ingen riktig människa) gjord av en filmmodell. Ägaren är inte programmerare och dömer med ögat, strängt. Du kan inte se filmen; du ser blad med rutor ur den och närbilder.',
    `Provet heter "${scrub(String(info.title ?? name))}". Döm det du ser, inte vad provet säger om sig självt.`,
    'Checklistan, med ägarens egna ord:', checklist(CASINO),
    'Bilderna, i ordning:', ...images.map((im, i) => `${i + 1}. ${im.name}: ${im.what}`),
    measures ? `Mått som säger var det är värt att titta (de dömer inte):\n${measures}` : '',
    'Svara på svenska i JSON: domen som ägaren skulle fälla den (Bra, Nja eller Inte bra), de tre tyngsta skälen med fil och ruta eller sekund, det du skulle rätta utöver det, och hur säker du är (hög, medel, låg).',
  ].filter(Boolean).join('\n\n');

  // the cost before the call: patches of 32 pixels times 1.2 per picture, the text at about 3 characters a token, the output at its cap
  const imageTokens = images.reduce((s, im) => s + Math.ceil(Math.ceil(im.w / 32) * Math.ceil(im.h / 32) * 1.2), 0);
  const worst = (imageTokens + prompt.length / 3) * PRICE.input + MAX_OUTPUT * PRICE.output;
  // The caps, and the booking of this run's worst case, as one step under the lock: a second run at the same moment
  // waits here, and then counts this one's worst case with what is spent.
  const book = (row: Record<string, unknown>) => { mkdirSync(path.dirname(LEDGER), {recursive: true}); appendFileSync(LEDGER, JSON.stringify(row) + '\n'); };
  const run = randomUUID();
  let key = o.key ?? process.env.OPENAI_API_KEY;
  const stop = await withLock(CASINO, LEDGER_LOCK, async (): Promise<number | null> => {
    const rows = counted(ledger(CASINO), now());
    const spentProof = rows.filter((r) => r.prov === name).reduce((s, r) => s + r.kostnad, 0), spentNight = rows.reduce((s, r) => s + r.kostnad, 0);
    console.log(`${name}: ${images.length} bilder (${images.map((i) => i.name).join(', ')}), ungefär ${imageTokens} bildtecken; värsta kostnad ${worst.toFixed(3)} USD. Hittills: provet ${spentProof.toFixed(3)}, natten ${spentNight.toFixed(3)} USD.`);
    if (spentProof + worst > MAX_PROOF) { console.error(`Stannar: taket ${MAX_PROOF} USD per prov skulle passeras.`); return 3; }
    if (spentNight + worst > MAX_NIGHT) { console.error(`Stannar: taket ${MAX_NIGHT} USD för natten skulle passeras.`); return 3; }
    if (dry) { console.log('--torr: inget skickat.'); return 0; }
    if (!key) {
      // (a key file that is there but cannot be read is said as that, never as no key)
      try { process.loadEnvFile(path.join(CASINO, '.env.local')); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') { console.error(`Nyckelfilen .env.local i repots rot går inte att läsa (${(error as NodeJS.ErrnoException).code ?? 'okänt fel'}): inget skickat.`); return 4; } }
      key = process.env.OPENAI_API_KEY;
    }
    if (!key) { console.error('Ingen OPENAI_API_KEY i miljön eller i .env.local i repots rot: den externa rösten saknas, och domen står på domaren ensam.'); return 4; }
    book({tid: new Date(now()).toISOString(), prov: name, modell: MODEL, filer: images.map((i) => i.name), input: 0, cached: 0, output: 0, reasoning: 0, kostnad: Math.ceil(worst * 1e5) / 1e5, dom: 'reserverad', reserverad: run});
    return null;
  });
  if (stop !== null) return stop;

  const schema = {type: 'object', additionalProperties: false, required: ['dom', 'skal', 'ratta', 'sakerhet'], properties: {
    dom: {type: 'string', enum: ['Bra', 'Nja', 'Inte bra']},
    skal: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['vad', 'fil', 'ruta'], properties: {vad: {type: 'string'}, fil: {type: 'string'}, ruta: {type: 'string'}}}},
    ratta: {type: 'array', items: {type: 'string'}},
    sakerhet: {type: 'string', enum: ['hög', 'medel', 'låg']},
  }};
  const body = {
    model: MODEL, max_output_tokens: MAX_OUTPUT, reasoning: {effort: 'medium'}, store: false,
    text: {format: {type: 'json_schema', name: 'dom', strict: true, schema}},
    input: [{role: 'user', content: [{type: 'input_text', text: prompt}, ...images.map((im) => ({type: 'input_image', detail: 'high', image_url: `data:image/jpeg;base64,${im.data.toString('base64')}`}))]}],
  };
  let res: Response;
  try { res = await fetch('https://api.openai.com/v1/responses', {method: 'POST', headers: {Authorization: `Bearer ${key}`, 'Content-Type': 'application/json'}, body: JSON.stringify(body)}); }
  catch (error) {
    console.error(`Inget svar kom (${(error as Error).message}). Om anropet togs emot är inte känt: dess värsta kostnad, ${worst.toFixed(3)} USD, står kvar i liggaren i ${NIGHT_HOURS} timmar.`);
    throw error;
  }
  // The answer, and what it cost: as its usage says, or, where that cannot be read (the body cut off or no JSON, or a
  // whole answer that does not say it), the worst case, since it may have been charged in full. A refusal that says
  // why (an error's JSON, no usage) cost nothing.
  let json: any = null;
  try { json = await res.json(); } catch { /* cut off or not JSON: what it cost is not known, and the worst case stands below */ }
  const u = json?.usage, known = typeof u?.input_tokens === 'number' && typeof u?.output_tokens === 'number';
  const cached = known ? u.input_tokens_details?.cached_tokens ?? 0 : 0;
  const cost = known ? (u.input_tokens - cached) * PRICE.input + cached * PRICE.cached + u.output_tokens * PRICE.output : res.ok || json === null ? worst : 0;
  let verdict: any = null;
  const text = (json?.output ?? []).flatMap((o: any) => o.type === 'message' ? o.content ?? [] : []).find((c: any) => c.type === 'output_text')?.text;
  try { verdict = text ? JSON.parse(text) : null; } catch { verdict = null; }
  const model = json?.model ?? MODEL;
  // What the call cost, in the place of the worst case booked before it.
  await withLock(CASINO, LEDGER_LOCK, async () => book({tid: new Date(now()).toISOString(), prov: name, modell: model, filer: images.map((i) => i.name), input: known ? u.input_tokens : 0, cached, output: known ? u.output_tokens : 0,
    reasoning: known ? u.output_tokens_details?.reasoning_tokens ?? 0 : 0, kostnad: Math.ceil(cost * 1e5) / 1e5, dom: verdict?.dom ?? (json === null ? `oläsbart svar ${res.status}` : `fel ${res.status}`), reservation: run}));
  if (!res.ok || !verdict) {
    console.error(`Inget svar att läsa (HTTP ${res.status})${json === null ? ': svaret gick inte att läsa, och dess värsta kostnad står i liggaren' : `: ${String(json.error?.message ?? json.status ?? '').slice(0, 300)}`}. Kostnad ${cost.toFixed(4)} USD${known ? '' : ' (den värsta)'}.`);
    return 1;
  }
  // The verdict, said first: it is paid for, and what follows only keeps it.
  console.log(`Extern domare (OpenAI, ${model}): ${verdict.dom} (${verdict.sakerhet}); ${cost.toFixed(4)} USD.`);
  for (const s of verdict.skal ?? []) console.log(`- ${s.vad} [${s.fil}, ${s.ruta}]`);
  if (verdict.ratta?.length) console.log(`Skulle rätta: ${verdict.ratta.join('; ')}`);
  // Kept in the material, and in the proof itself, where the studio shows it: the material in slask is temporary, and a
  // verdict that lay only there was lost four times in one day (2026-11-27). An earlier round's external verdict is kept
  // beside the new one, and oenig says whether the two judges differ. Each file whole or as it was (replaceFileSync).
  const unwritten: string[] = [];
  const keep = (where: string, write: () => void) => { try { write(); } catch (error) { unwritten.push(`${where} (${(error as NodeJS.ErrnoException).code ?? (error as Error).message})`); } };
  keep(`${MATERIAL}/extern-dom.json`, () => { mkdirSync(material, {recursive: true}); replaceFileSync(path.join(material, 'extern-dom.json'), JSON.stringify({modell: model, tid: new Date().toISOString(), kostnad_usd: Math.round(cost * 1e4) / 1e4, filer: images.map((i) => i.name), ...verdict}, null, 1)); });
  if (proofFile) keep(`${proofAt.rel}/proof.json`, () => {
    const proof = JSON.parse(readFileSync(proofFile, 'utf8')), judge = proof.domare ?? {}, {extern_obs: _obs, ...rest} = judge;
    const extern = {av: `Extern domare (OpenAI, ${model})`, dom: verdict.dom, sakerhet: verdict.sakerhet, skal: verdict.skal, ratta: verdict.ratta ?? [],
      filer: images.map((i) => path.basename(i.name)), kostnad_usd: Math.round(cost * 1e4) / 1e4, tid: new Date().toISOString().slice(0, 10)};
    proof.domare = {...rest, ...(judge.extern?.dom ? {extern_forra: judge.extern} : {}), extern, ...(judge.dom ? {oenig: verdict.dom !== judge.dom} : {})};
    replaceFileSync(proofFile, JSON.stringify(proof, null, 2) + '\n');
  });
  if (unwritten.length) {
    console.error(`Domen ovan är betald och bokförd, men kunde inte skrivas i ${unwritten.join(' och ')}: filen står som den var. För in domen för hand (skillen doma), eller kör om när felet är borta (kostar en gång till).`);
    return 5;
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  const args = process.argv.slice(2), at = args.indexOf('--bilder');
  process.exitCode = await judge(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--bilder'), {bilder: at >= 0 ? (args[at + 1] ?? '').split(',').filter(Boolean) : undefined, dry: args.includes('--torr')});
}
