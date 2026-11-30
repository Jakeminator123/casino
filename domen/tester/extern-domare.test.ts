// Skyddar: personer och pengar – inget ur filmen av riktiga dealrar (live-bj/, också rutorna i slask/live-bj/) eller hans
// egna foton (private/) skickas till den externa domaren, vad vägen än heter (en länk, en junction, en hård länk, ..);
// orden som skickas bär varken hans namn eller en sökväg; och taken per prov och per natt håller också när två
// körningar går samtidigt.
// Allt här är ett låtsasrepo i en tillfällig mapp och ett låtsasnät: inget anrop görs, ingen nyckel läses och ingen
// riktig ruta ur filmen öppnas.
// Run: node --test domen/tester/extern-domare.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import fs, {existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {MAX_PROOF, judge, refused, scrub} from '../domare/extern-domare.ts';

type T = {after(fn: () => void): void};
const png = (file: string) => { mkdirSync(path.dirname(file), {recursive: true}); return sharp({create: {width: 64, height: 64, channels: 3, background: '#808080'}}).png().toFile(file); };
const text = (file: string, body: string) => { mkdirSync(path.dirname(file), {recursive: true}); writeFileSync(file, body); };

/** A made-up repo: the proof p with its material, a "frame of the film" in live-bj/ and in slask/live-bj/, and one of "his photos". */
async function repo(t: T) {
  const base = mkdtempSync(path.join(tmpdir(), 'extern-domare-')), root = path.join(base, 'casino');
  t.after(() => rmSync(base, {recursive: true, force: true}));
  text(path.join(root, '.claude/skills/doma/SKILL.md'), '# doma\n\n## Vad Jakob fäller på\n\n- Skak och stelhet.\n\n## Annat\n');
  await png(path.join(root, 'domen/prov/p/a.png'));
  text(path.join(root, 'domen/prov/p/proof.json'), JSON.stringify({title: 'Provet p'}));
  await png(path.join(root, 'slask/domen/domare/p/film/blad-01.png'));
  text(path.join(root, 'slask/domen/domare/p/film/titta-har.txt'), 'Underlag för film\n  Darr: 0.2\n');
  await png(path.join(root, 'live-bj/rutor/blad-01.png'));
  text(path.join(root, 'live-bj/rutor/titta-har.txt'), 'Underlag ur filmen av DEN RIKTIGA DEALERN\n');
  await png(path.join(root, 'slask/live-bj/sam/live/t100.png'));
  await png(path.join(root, 'private/foto.png'));
  await png(path.join(base, 'utanfor.png'));
  return {base, root};
}

/** A made-up net: counts the calls, keeps what was sent, answers as OpenAI does after a short while. */
function net(answer: {status?: number; dom?: string} = {}) {
  const sent: string[] = [];
  const fetch = (async (_url: unknown, init?: {body?: unknown}) => {
    sent.push(String(init?.body ?? ''));
    await new Promise(r => setTimeout(r, 40));
    const status = answer.status ?? 200;
    return {ok: status < 300, status, json: async () => ({model: 'lats-modell', usage: {input_tokens: 2000, output_tokens: 500},
      output: [{type: 'message', content: [{type: 'output_text', text: JSON.stringify({dom: answer.dom ?? 'Nja', skal: [{vad: 'skak', fil: 'a.png', ruta: '3'}], ratta: [], sakerhet: 'medel'})}]}]})};
  }) as unknown as typeof globalThis.fetch;
  return {fetch, sent};
}
const quiet = {say: () => {}, err: () => {}};
const ledger = (root: string) => { const f = path.join(root, '.runtime/extern-domare/liggare.jsonl'); return existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []; };

test('a picture of the proof or of its material is let through; live-bj/, private/ and outside the repo are refused', async t => {
  const {root, base} = await repo(t);
  assert.equal(refused(path.join(root, 'slask/domen/domare/p/film/blad-01.png'), root), null);
  assert.equal(refused(path.join(root, 'domen/prov/p/a.png'), root), null);
  assert.match(refused(path.join(root, 'live-bj/rutor/blad-01.png'), root) ?? '', /live-bj/);
  assert.match(refused(path.join(root, 'private/foto.png'), root) ?? '', /private/);
  assert.match(refused(path.join(base, 'utanfor.png'), root) ?? '', /utanför/);
  assert.match(refused(path.join(root, 'slask/domen/domare/p/../../../../live-bj/rutor/blad-01.png'), root) ?? '', /live-bj/, 'a path with .. is judged by where it ends');
});

test('a junction, a hard link and the frames cut into slask/live-bj/ are refused: the real path decides, not the written one', async t => {
  const {root} = await repo(t);
  symlinkSync(path.join(root, 'live-bj/rutor'), path.join(root, 'slask/domen/domare/p/lank'), 'junction');
  symlinkSync(path.join(root, 'private'), path.join(root, 'domen/prov/p/original'), 'junction');
  linkSync(path.join(root, 'live-bj/rutor/blad-01.png'), path.join(root, 'slask/domen/domare/p/film/blad-02.png'));
  assert.match(refused(path.join(root, 'slask/domen/domare/p/lank/blad-01.png'), root) ?? '', /live-bj/, 'a junction under the material');
  assert.match(refused(path.join(root, 'domen/prov/p/original/foto.png'), root) ?? '', /private/, 'a junction in a proof');
  assert.match(refused(path.join(root, 'slask/domen/domare/p/film/blad-02.png'), root) ?? '', /hård länk/, 'a second name of a frame of the film');
  assert.match(refused(path.join(root, 'slask/live-bj/sam/live/t100.png'), root) ?? '', /live-bj/, 'the frames cut for the measuring');
});

test('a run whose material leads into live-bj/ through a junction sends nothing, neither picture nor text', async t => {
  const {root} = await repo(t), {fetch, sent} = net();
  // The material of a second film is a junction to a folder of frames of the film, with a sheet and the measures' text in it.
  symlinkSync(path.join(root, 'live-bj/rutor'), path.join(root, 'slask/domen/domare/p/kalla'), 'junction');
  assert.equal(await judge(path.join(root, 'domen/prov/p'), {root, fetch, key: 'lats', ...quiet}), 2);
  assert.equal(sent.length, 0, 'no call');
  assert.deepEqual(ledger(root), [], 'and nothing booked');
});

test('a folder of frames of the film is no proof, wherever it lies; nor is one outside the repo', async t => {
  const {root, base} = await repo(t), {fetch, sent} = net();
  const said: string[] = [];
  assert.equal(await judge(path.join(root, 'slask/live-bj/sam/live'), {root, fetch, key: 'lats', say: () => {}, err: l => said.push(l)}), 2);
  assert.match(said.join('\n'), /live-bj/);
  assert.equal(await judge(path.join(root, 'live-bj/rutor'), {root, fetch, key: 'lats', ...quiet}), 2);
  assert.equal(await judge(base, {root, fetch, key: 'lats', ...quiet}), 2);
  assert.equal(await judge(path.join(root, 'domen/prov/p'), {root, fetch, key: 'lats', bilder: ['../../../live-bj/rutor/blad-01.png'], ...quiet}), 2, '--bilder with .. out of the proof');
  assert.equal(sent.length, 0);
});

test('an honest proof is sent once, by file names only, and the verdict is booked and written into the proof', async t => {
  const {root} = await repo(t), {fetch, sent} = net({dom: 'Inte bra'});
  assert.equal(await judge(path.join(root, 'domen/prov/p'), {root, fetch, key: 'lats', ...quiet}), 0);
  assert.equal(sent.length, 1);
  const body = JSON.parse(sent[0]), words: string = body.input[0].content[0].text;
  assert.equal(body.input[0].content.filter((c: {type: string}) => c.type === 'input_image').length, 2, 'the sheet and the proof\'s own picture');
  assert.match(words, /film\/blad-01\.png/); assert.match(words, /a\.png/); assert.match(words, /Darr: 0\.2/);
  assert.ok(!words.includes(root) && !/[A-Za-z]:\\/.test(words), 'no path in the words');
  assert.doesNotMatch(words, /Jakob/);
  const rows = ledger(root).filter(r => !r.reserverad);
  assert.equal(rows.length, 1); assert.equal(rows[0].prov, 'p'); assert.equal(rows[0].dom, 'Inte bra');
  assert.equal(JSON.parse(readFileSync(path.join(root, 'domen/prov/p/proof.json'), 'utf8')).domare.extern.dom, 'Inte bra');
});

test('two runs at once cannot both pass the cap for a proof: the second is refused before it calls', async t => {
  const {root} = await repo(t), {fetch, sent} = net();
  // The proof has 0.10 USD behind it: one more call fits under MAX_PROOF (a call's worst case is about 0.25), two do not.
  text(path.join(root, '.runtime/extern-domare/liggare.jsonl'), JSON.stringify({tid: new Date().toISOString(), prov: 'p', modell: 'm', filer: [], input: 0, cached: 0, output: 0, reasoning: 0, kostnad: 0.1, dom: 'Nja'}) + '\n');
  const codes = await Promise.all([1, 2].map(() => judge(path.join(root, 'domen/prov/p'), {root, fetch, key: 'lats', ...quiet})));
  assert.equal(sent.length, 1, 'one call, not two');
  assert.deepEqual([...codes].sort(), [0, 3], 'one verdict, one refusal at the cap');
  const spent = ledger(root).filter(r => !r.reserverad).reduce((s, r) => s + r.kostnad, 0);
  assert.ok(spent <= MAX_PROOF, `booked ${spent} USD`);
});

test('a run that never got its answer keeps its worst case in the ledger; an answered one counts what it cost', async t => {
  const {root} = await repo(t);
  const dead = (async () => { throw new Error('nätet föll'); }) as unknown as typeof globalThis.fetch;
  await assert.rejects(judge(path.join(root, 'domen/prov/p'), {root, fetch: dead, key: 'lats', ...quiet}), /nätet föll/);
  // Unknown whether it was charged: its worst case stands, so the next run sees the cap as nearly reached and stops.
  const {fetch, sent} = net();
  assert.equal(await judge(path.join(root, 'domen/prov/p'), {root, fetch, key: 'lats', ...quiet}), 0, 'one more fits under the cap');
  assert.equal(await judge(path.join(root, 'domen/prov/p'), {root, fetch, key: 'lats', ...quiet}), 3, 'a third does not: the unanswered run\'s worst case still counts');
  assert.equal(sent.length, 1);
  // An answered run is counted at what it cost (2000 tokens in, 500 out: 0.04 USD), not at its worst case.
  const other = await repo(t), n = net();
  for (let i = 0; i < 2; i++) assert.equal(await judge(path.join(other.root, 'domen/prov/p'), {root: other.root, fetch: n.fetch, key: 'lats', ...quiet}), 0);
  assert.equal(n.sent.length, 2);
});

/** The disk fills while work runs: a write to a file `fails` picks lands half its text, then fails (ENOSPC). */
async function halfWritten<T>(fails: (file: string) => boolean, work: () => Promise<T>): Promise<T> {
  const write = fs.writeFileSync;
  fs.writeFileSync = ((file: fs.PathOrFileDescriptor, data: string | NodeJS.ArrayBufferView, o?: fs.WriteFileOptions) => {
    if (typeof file === 'string' && fails(file.replace(/\\/g, '/'))) {
      write(file, String(data).slice(0, Math.floor(String(data).length / 2)), o);
      throw Object.assign(new Error(`ENOSPC: no space left on device, write '${file}'`), {code: 'ENOSPC'});
    }
    return write(file, data, o);
  }) as typeof fs.writeFileSync;
  syncBuiltinESMExports();
  try { return await work(); } finally { fs.writeFileSync = write; syncBuiltinESMExports(); }
}

test('a paid verdict is never lost to a half write: proof.json stays whole, the verdict is kept in the material and said', async t => {
  const {root} = await repo(t), {fetch, sent} = net({dom: 'Inte bra'}), said: string[] = [];
  const proofDir = path.join(root, 'domen/prov/p'), proof = path.join(proofDir, 'proof.json'), before = readFileSync(proof, 'utf8');
  const code = await halfWritten(f => f.startsWith(proofDir.replace(/\\/g, '/') + '/'), () =>
    judge(proofDir, {root, fetch, key: 'lats', say: l => said.push(l), err: l => said.push(l)}));
  assert.equal(sent.length, 1, 'the call was made and paid');
  assert.notEqual(code, 0, 'the run says it did not finish');
  assert.equal(readFileSync(proof, 'utf8'), before, 'proof.json as it was: whole, with its title');
  assert.equal(JSON.parse(readFileSync(path.join(root, 'slask/domen/domare/p/extern-dom.json'), 'utf8')).dom, 'Inte bra', 'the verdict kept in the material');
  assert.match(said.join('\n'), /Inte bra/, 'and said');
  assert.match(said.join('\n'), /proof\.json/, 'with what could not be written');
  assert.deepEqual(readdirSync(proofDir).filter(n => n.endsWith('.tmp')), [], 'no temporary file is left in the proof');
  assert.equal(ledger(root).filter(r => r.reservation).length, 1, 'the cost is booked');
});

test('a paid answer that cannot be read books the call\'s worst case, never nothing: the cap still counts it', async t => {
  const {root} = await repo(t), sent: string[] = [];
  // The proof has 0.10 USD behind it. A call whose answer cannot be read (cut off, not JSON) may have been charged in full.
  text(path.join(root, '.runtime/extern-domare/liggare.jsonl'), JSON.stringify({tid: new Date().toISOString(), prov: 'p', modell: 'm', filer: [], input: 0, cached: 0, output: 0, reasoning: 0, kostnad: 0.1, dom: 'Nja'}) + '\n');
  const cut = (async (_url: unknown, init?: {body?: unknown}) => { sent.push(String(init?.body ?? '')); return {ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected end of JSON input'); }}; }) as unknown as typeof globalThis.fetch;
  assert.notEqual(await judge(path.join(root, 'domen/prov/p'), {root, fetch: cut, key: 'lats', ...quiet}), 0, 'no verdict');
  const booked = ledger(root).filter(r => r.reservation);
  assert.equal(booked.length, 1); assert.ok(booked[0].kostnad > 0.2, `the worst case is booked, not ${booked[0].kostnad}`);
  // So a second run, whose worst case would pass the cap per proof, is refused before it calls.
  const {fetch} = net();
  assert.equal(await judge(path.join(root, 'domen/prov/p'), {root, fetch, key: 'lats', ...quiet}), 3);
  assert.equal(sent.length, 1, 'one call only');
});

test('--torr sends nothing and books nothing', async t => {
  const {root} = await repo(t), {fetch, sent} = net();
  assert.equal(await judge(path.join(root, 'domen/prov/p'), {root, fetch, key: 'lats', dry: true, ...quiet}), 0);
  assert.equal(sent.length, 0); assert.deepEqual(ledger(root), []);
});

test('the words sent carry neither his name nor a path', () => {
  const out = scrub('Jakobs dom: Jakob såg C:\\Users\\someone\\film.mp4 och /Users/someone/x.png');
  assert.doesNotMatch(out, /Jakob|Users|someone/);
  assert.match(out, /ägarens dom: ägaren såg/);
});
