// Jakob's word on the proofs as the lab server reads and writes it (GET and PUT /api/proof-notes in studion/server/server.ts), and
// the main agent's answer and read mark (domen/verktyg/proof-notes.ts). The register and its rules: domen/verktyg/proof-notes-register.ts.
// The page sends the note's revision as it read it (NEW_REVISION for a proof or file he has said nothing about). The server
// and the tool are two processes: every write takes the checkout's lock on the register (lagret/write-lock.ts), so that the
// read, the revision check and the write are one step for both. The file is replaced atomically and only from a register the
// strict reader accepts, and a register a hand edit changed meanwhile is read again. A register another program holds is
// waited out for a second or two; held longer, the word is refused in words (503) and nothing is written. Every word of his
// is also appended to .runtime/proof-notes.jsonl, outside Git, so that a word an agent's edit lost can be found again; a log
// line that cannot be written is said in the answer (varning) and on the console.
import path from 'node:path';
import {StoreError, appendText, heldFor, readTextOrNull, replaceText, withLock} from '../../lagret/write-lock.ts';
import {NOTES_FILE, applyAgent, applyChange, emptyNotes, formatNotes, noteRevision, readNotes, readPlace, validateChange, NEW_REVISION, type Note, type NotesRegister} from './proof-notes-register.ts';

/** The largest word the server takes (a text of TEXT_LIMIT characters and some room). */
export const NOTE_BYTES = 8192;
export type ShownNote = Note & {revision: string};
export type NotesAnswer = {schemaVersion: 1; newRevision: string; notes: ShownNote[]};
/** varning: the word is saved, but its line in the log could not be written, in words. */
export type SavedNote = {proof: string; file: string | null; note: ShownNote | null; varning?: string};
/** The log of every word of his, outside Git, from the repo root. */
export const NOTES_LOG = '.runtime/proof-notes.jsonl';

type Raw = Record<string, unknown> & {notes: Record<string, unknown>[]};

export function proofNotesStore(root: string, now: () => string = () => new Date().toISOString()) {
  const file = path.join(root, ...NOTES_FILE.split('/'));

  /** The register's text, as parsed, and as checked. No file is an empty register; an unreadable one is refused (422). */
  async function read(): Promise<{text: string | null; raw: Raw; register: NotesRegister}> {
    let text: string | null;
    try { text = await readTextOrNull(file); } catch (error) { throw heldFor(error, NOTES_FILE); }
    if (text === null) return {text: null, raw: emptyNotes() as Raw, register: {schemaVersion: 1, notes: []}};
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { throw new StoreError(422, `${NOTES_FILE} är inte giltig JSON.`); }
    return {text, raw: raw as Raw, register: readNotes(raw)};
  }

  /** Every note for the page (GET /api/proof-notes), in the register's order, each with its revision. */
  async function answer(): Promise<NotesAnswer> {
    const {raw, register} = await read();
    return {schemaVersion: 1, newRevision: NEW_REVISION, notes: register.notes.map((n, i) => ({...n, revision: noteRevision(raw.notes[i])}))};
  }

  /** Writes the register made from what lies there now, under the lock; again when a hand edit changed it in between (twice). */
  function write(change: (before: {raw: Raw; register: NotesRegister}) => Raw): Promise<NotesRegister> {
    return withLock(root, NOTES_FILE, async () => {
      for (let attempt = 0; ; attempt++) {
        const before = await read();
        const text = formatNotes(change(before));
        const checked = readNotes(JSON.parse(text));
        if (await replaceText(file, text, before.text, NOTES_FILE)) return checked;
        if (attempt >= 2) throw new StoreError(409, 'Registret ändrades medan ordet sparades. Försök igen.');
      }
    });
  }

  /** Jakob's word from the page (PUT /api/proof-notes): {proof, file, choice, text}, against the note's revision. */
  async function save(body: unknown, expected: string | undefined, kanal?: 'chatt'): Promise<SavedNote> {
    const place = readPlace(body), change = validateChange(body);
    if (!expected) throw new StoreError(428, 'Läs orden innan du skriver.');
    const at = now();
    let written: Record<string, unknown> | null = null;
    const register = await write(({raw}) => {
      const before = raw.notes.find(n => n.proof === place.proof && (n.file ?? null) === place.file) ?? null;
      if (noteRevision(before) !== expected) throw new StoreError(409, 'Ordet har ändrats sedan det lästes. Läs om och skriv igen.');
      const next = applyChange(raw, place, change, at);
      written = next.note;
      if (kanal && written) written.kanal = kanal;
      return next.raw;
    });
    let varning: string | undefined;
    try { await appendText(path.join(root, ...NOTES_LOG.split('/')), JSON.stringify({...place, ...change, at, ...(kanal ? {kanal} : {})}) + '\n'); }
    catch (error) {
      varning = `Ordet är sparat i ${NOTES_FILE}, men loggen ${NOTES_LOG} gick inte att skriva (${(error as NodeJS.ErrnoException).code ?? (error as Error).message}).`;
      console.error(varning);
    }
    const note = written ? register.notes.find(n => n.id === (written as {id: number}).id) ?? null : null;
    return {...place, note: note ? {...note, revision: noteRevision(written)} : null, ...(varning ? {varning} : {})};
  }

  /** The main agent's answer to note id, which also marks it read (domen/verktyg/proof-notes.ts --answer). */
  const answerNote = (id: number, text: string) => write(({raw}) => applyAgent(raw, id, {answer: text, read: now()}));
  /** The main agent has read note id (domen/verktyg/proof-notes.ts --read). */
  const markRead = (id: number) => write(({raw}) => applyAgent(raw, id, {read: now()}));

  return {read, answer, save, answerNote, markRead};
}
