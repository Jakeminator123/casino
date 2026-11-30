// Jakob's answers from the studio's view Beslut, and the register as the view reads it (GET and PUT /api/decisions in
// studion/server/server.ts). A write rewrites only the `answer` block of one entry of domen/beslut.json: every other entry, and
// every other key of that one, stays as it was (the register is kept as JSON.stringify writes it with two spaces, which
// domen/tester/decision-register.test.ts checks, so the other lines stay byte for byte). The guards:
// the page must send the entry's revision as it read it, and the file is replaced atomically and only from a register the
// strict reader accepts. More than one process can hold a store (the studio's server, a trial server of the same
// checkout on another port): every write takes the checkout's lock on the register (lagret/write-lock.ts), as his notes
// do (proof-notes-store.ts), so that the read, the revision check and the write are one step for all of them. An agent
// adds and takes out cards with domen/verktyg/beslut.ts, under the same lock; a hand edit takes none: if it saves the
// register while an answer is being written, the answer is written again on what lies there now. A register another
// program holds (Windows answers EBUSY or EPERM) is waited out for a second or two, read and rename alike
// (lagret/write-lock.ts); held longer, the answer is refused in words (503) and nothing is written, never silently. Every
// answer is also appended to .runtime/decision-answers.jsonl, outside Git, so that an answer an agent's edit lost can be
// found again; a log line that cannot be written is said in the answer (varning) and on the server's console.
import {readFile, readdir, realpath} from 'node:fs/promises';
import path from 'node:path';
import {StoreError, appendText, heldFor, readTextOrNull, replaceText, withLock} from '../../lagret/write-lock.ts';
import {ID, REGISTER_FILE, applyAnswer, entryRevision, formatRegister, pickShown, readRegister, validateAnswer, type Decision, type Register} from './decision-register.ts';

/** The largest answer the server takes (a note of NOTE_LIMIT characters and some room). */
export const ANSWER_BYTES = 8192;
/** What a card shows: a film or picture of the entry's proof, as an address of the lab server. */
export type Shown = {name: string; path: string; kind: 'video' | 'image'};
/** An entry as the page gets it: with its revision, what to show, and a short line when the proof or its file is missing. */
export type ShownDecision = Decision & {revision: string; shown: Shown | null; missing: string | null};
export type DecisionsAnswer = {schemaVersion: 1; decisions: ShownDecision[]};
/** varning: the answer is saved, but something beside it failed (its line in the log), in words. */
export type Saved = {decision: ShownDecision; revision: string; varning?: string};
/** The log of every answer, outside Git, from the repo root. */
export const ANSWER_LOG = '.runtime/decision-answers.jsonl';

type Raw = Record<string, unknown> & {decisions: Record<string, unknown>[]};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export function decisionStore(root: string, now: () => string = () => new Date().toISOString()) {
  const file = path.join(root, ...REGISTER_FILE.split('/'));
  const proofs = path.join(root, 'domen', 'prov');

  /** The register's text, as parsed, and as checked. No file is an empty register; an unreadable one is refused (422), one held by another program for long (503). */
  async function read(): Promise<{text: string | null; raw: Raw | null; register: Register}> {
    let text: string | null;
    try { text = await readTextOrNull(file); } catch (error) { throw heldFor(error, REGISTER_FILE); }
    if (text === null) return {text: null, raw: null, register: {schemaVersion: 1, decisions: []}};
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { throw new StoreError(422, `${REGISTER_FILE} är inte giltig JSON.`); }
    const register = readRegister(raw); // a RegisterError (422) names every problem
    return {text, raw: raw as Raw, register};
  }

  /** The proof's film or picture for a card, only from a folder that really lies under domen/prov/. */
  async function shownOf(d: Decision): Promise<{shown: Shown | null; missing: string | null}> {
    if (!d.proof) return {shown: null, missing: null};
    // (a proof that is not here says so; one that is here but cannot be read says that, never "nothing in it")
    let unread: string | null = null;
    const gone = (error: unknown) => { const code = (error as NodeJS.ErrnoException).code ?? 'okänt fel'; if (code !== 'ENOENT') unread ??= code; return null; };
    const base = await realpath(proofs).catch(gone), folder = await realpath(path.join(proofs, d.proof)).catch(gone);
    if (unread) return {shown: null, missing: `Provet ${d.proof} går inte att läsa just nu (${unread}).`};
    if (!base || folder !== path.join(base, d.proof)) return {shown: null, missing: `Provet ${d.proof} finns inte på den här datorn.`};
    let entries;
    try { entries = await readdir(folder, {withFileTypes: true}); }
    catch (error) { return {shown: null, missing: (error as NodeJS.ErrnoException).code === 'ENOENT' ? `Provet ${d.proof} finns inte på den här datorn.` : `Provet ${d.proof} går inte att läsa just nu (${(error as NodeJS.ErrnoException).code ?? 'okänt fel'}).`}; }
    const names = entries.filter(entry => entry.isFile()).map(entry => entry.name);
    let labels: Record<string, unknown> | null = null;
    try { const info: unknown = JSON.parse(await readFile(path.join(folder, 'proof.json'), 'utf8')); if (object(info) && object(info.labels)) labels = info.labels; } catch {}
    const pick = pickShown(names, labels, d.file);
    if (!pick) return {shown: null, missing: d.file ? `Filen ${d.file} finns inte i provet.` : 'Provet har ingen film eller bild.'};
    return {shown: {...pick, path: `domen/prov/${d.proof}/${pick.name}`}, missing: null};
  }

  const shown = async (d: Decision, entry: unknown): Promise<ShownDecision> => ({...d, revision: entryRevision(entry), ...await shownOf(d)});

  /** Every entry for the page (GET /api/decisions), in the register's order. */
  async function answer(): Promise<{schemaVersion: 1; decisions: ShownDecision[]}> {
    const {raw, register} = await read();
    return {schemaVersion: 1, decisions: await Promise.all(register.decisions.map((d, i) => shown(d, raw!.decisions[i])))};
  }

  /** Jakob's answer to one entry (PUT /api/decisions/<id>): {value, note}, value null to take it back. */
  async function save(id: string, value: unknown, expected: string | undefined): Promise<Saved> {
    if (typeof id !== 'string' || id.length > 60 || !ID.test(id)) throw new StoreError(400, 'Ogiltigt id.');
    return withLock(root, REGISTER_FILE, async () => {
      for (let attempt = 0; ; attempt++) {
        const before = await read();
        const index = before.register.decisions.findIndex(d => d.id === id);
        if (!before.raw || index < 0) throw new StoreError(404, 'Frågan finns inte längre i registret.');
        if (!expected) throw new StoreError(428, 'Läs frågorna innan du svarar.');
        const entry = before.raw.decisions[index];
        if (entryRevision(entry) !== expected) throw new StoreError(409, 'Frågan har ändrats sedan den lästes. Läs om och svara igen.');
        const change = validateAnswer(value, before.register.decisions[index]);
        const at = now(), next = applyAnswer(entry, change, at);
        // Spreading keeps every key where it was; only the one entry's answer is new.
        const text = formatRegister({...before.raw, decisions: before.raw.decisions.map((d, i) => (i === index ? next : d))});
        const checked = readRegister(JSON.parse(text));
        // (replaced only while the file still holds what was read: a hand edit in between is read again, twice)
        if (!await replaceText(file, text, before.text, REGISTER_FILE)) {
          if (attempt < 2) continue;
          throw new StoreError(409, 'Registret ändrades medan svaret sparades. Försök igen.');
        }
        let varning: string | undefined;
        try { await appendText(path.join(root, ...ANSWER_LOG.split('/')), JSON.stringify({id, before: entry.answer ?? null, after: next.answer, at}) + '\n'); }
        catch (error) {
          varning = `Svaret är sparat i ${REGISTER_FILE}, men loggen ${ANSWER_LOG} gick inte att skriva (${(error as NodeJS.ErrnoException).code ?? (error as Error).message}).`;
          console.error(varning);
        }
        const decision = await shown(checked.decisions[index], next);
        return {decision, revision: decision.revision, ...(varning ? {varning} : {})};
      }
    });
  }

  return {read, answer, save};
}
