// The cards in Beslut (domen/beslut.json) for an agent: one put in, one taken out, under the same lock the studio writes his
// answers under (lagret/write-lock.ts, decision-store.ts), so that an answer he gives meanwhile is never lost and the tool
// never writes over it. Each change reads what lies there now, is checked whole by the strict reader
// (decision-register.ts: every problem named, nothing written), and is written only while the file still holds what was
// read. Only the page writes `answer`: a card goes in with none, and taking one out says what he answered, for the commit.
//
//   node domen/verktyg/beslut.ts                      the cards, the most urgent first: id, waiting or his answer, the question
//   node domen/verktyg/beslut.ts lagg <kort.json>     puts the card in (one entry; answer null), last; --forst puts it first
//   node domen/verktyg/beslut.ts ut <id>              takes the card out, and says what he answered
//
// The card's file is one entry as decision-register.ts reads it: {id, kind, question, leads, chips, asked, from, ...}.
// Tests: domen/tester/decision-store.test.ts.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {StoreError, heldFor, readTextOrNull, replaceText, withLock} from '../../lagret/write-lock.ts';
import {REGISTER_FILE, formatRegister, readRegister, type Decision, type Register} from './decision-register.ts';

type Raw = Record<string, unknown> & {decisions: Record<string, unknown>[]};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export function decisionCards(root: string) {
  const file = path.join(root, ...REGISTER_FILE.split('/'));

  /** The register as it lies (no file: an empty one), checked; one that cannot be read is refused, and nothing is written. */
  async function read(): Promise<{text: string | null; raw: Raw; register: Register}> {
    let text: string | null;
    try { text = await readTextOrNull(file); } catch (error) { throw heldFor(error, REGISTER_FILE); }
    if (text === null) return {text, raw: {schemaVersion: 1, decisions: []}, register: {schemaVersion: 1, decisions: []}};
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { throw new StoreError(422, `${REGISTER_FILE} är inte giltig JSON: laga den först.`); }
    return {text, raw: raw as Raw, register: readRegister(raw)};
  }

  /** One change under the lock: made from what lies there now, checked whole, written only while it is still what was read (a hand edit in between is read again, twice). */
  function change<T>(how: (raw: Raw) => {raw: Raw; result: T}): Promise<T> {
    return withLock(root, REGISTER_FILE, async () => {
      for (let attempt = 0; ; attempt++) {
        const before = await read();
        const next = how(before.raw), text = formatRegister(next.raw);
        readRegister(JSON.parse(text));
        if (await replaceText(file, text, before.text, REGISTER_FILE)) return next.result;
        if (attempt >= 2) throw new StoreError(409, `${REGISTER_FILE} ändrades medan kortet skrevs. Försök igen.`);
      }
    });
  }

  /** Puts a card in: last, or first (the list's order is the order of urgency). It has no answer, and its id is new. */
  const add = (card: unknown, first = false): Promise<Record<string, unknown>> => change(raw => {
    if (!object(card)) throw new StoreError(400, 'Kortet ska vara en post: {id, kind, question, leads, chips, asked, from}.');
    if (card.answer !== undefined && card.answer !== null) throw new StoreError(400, 'Ett nytt kort har inget svar: answer är null, och bara sidan skriver det.');
    if (raw.decisions.some(d => d.id === card.id)) throw new StoreError(409, `Ett kort med id ${String(card.id)} finns redan.`);
    const entry = {...card, answer: null};
    return {raw: {...raw, decisions: first ? [entry, ...raw.decisions] : [...raw.decisions, entry]}, result: entry};
  });

  /** Takes a card out, answered or not: the card as it was, his answer in it. */
  const remove = (id: string): Promise<Decision> => change(raw => {
    const at = raw.decisions.findIndex(d => d.id === id);
    if (at < 0) throw new StoreError(404, `Inget kort i Beslut heter ${id}.`);
    return {raw: {...raw, decisions: raw.decisions.filter((_, i) => i !== at)}, result: readRegister({...raw, decisions: [raw.decisions[at]]}).decisions[0]};
  });

  return {read, add, remove};
}

/** A card in one line: its id, waiting or his answer, and the question. */
export function cardLine(d: Decision): string {
  const answer = d.answer ? `svar: ${d.chips.find(c => c.value === d.answer!.value)?.label ?? d.answer.value}${d.answer.note ? ` ("${d.answer.note}")` : ''}, ${d.answer.at.slice(0, 10)}` : 'väntar';
  return `${d.id}  [${answer}]  ${d.question}`;
}

async function main(argv: string[]): Promise<number> {
  const root = path.resolve(import.meta.dirname, '../..'), cards = decisionCards(root);
  if (argv.length === 0) {
    const {register} = await cards.read();
    console.log(register.decisions.length ? register.decisions.map(cardLine).join('\n') : 'Beslut har inga kort.');
    return 0;
  }
  if (argv[0] === 'lagg' && argv[1] && !argv[1].startsWith('--')) {
    let card: unknown;
    try { card = JSON.parse(readFileSync(argv[1], 'utf8')); } catch (error) { throw new StoreError(400, `Kortet i ${argv[1]} går inte att läsa: ${(error as Error).message}`); }
    const entry = await cards.add(card, argv.includes('--forst'));
    console.log(`Lagt i Beslut${argv.includes('--forst') ? ', först' : ''}: ${String(entry.id)}.`);
    return 0;
  }
  if (argv[0] === 'ut' && argv[1]) {
    const d = await cards.remove(argv[1]);
    console.log(`Taget ur Beslut: ${cardLine(d)}`);
    return 0;
  }
  console.error('Använd: node domen/verktyg/beslut.ts, ... lagg <kort.json> [--forst] eller ... ut <id> (se överst i filen).');
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; }, error => {
    const problems = (error as {problems?: string[]}).problems;
    console.error(problems?.length ? `${REGISTER_FILE} skulle inte hålla:\n  ${problems.join('\n  ')}` : (error as Error).message);
    process.exitCode = 1;
  });
}
