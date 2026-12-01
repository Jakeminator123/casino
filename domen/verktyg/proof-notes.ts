// What Jakob has said about the proofs in the studio's Granska, part Prov (domen/anteckningar.json), for the main agent:
//
//   node domen/verktyg/proof-notes.ts                    what he has said that the main agent has not read or answered, newest first
//   node domen/verktyg/proof-notes.ts --alla             every note, newest first, with the main agent's answer
//   node domen/verktyg/proof-notes.ts --answer 3 "Text"  the main agent's answer to note 3 (shown under his word as "Huvudagenten: …")
//   node domen/verktyg/proof-notes.ts --read 3           note 3 is read, without an answer
//
//   node domen/verktyg/proof-notes.ts --chatt <prov> <fil|-> "Hans exakta ord" [--val bra|inte-bra]
// Read his notes with this tool before a reply to him (.claude/skills/visa-for-jakob/SKILL.md).
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {proofNotesStore} from './proof-notes-store.ts';
import {CHOICES, cleanText, noteLine, readPlace, unreadNotes, type Choice, type Note} from './proof-notes-register.ts';

/** The repo root, from this file's own place (domen/verktyg/): the register is domen/anteckningar.json there. */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The tool's text for a list of notes. */
export function listing(notes: readonly Note[], all: boolean): string {
  if (!notes.length) return all ? 'Jakob har inte skrivit något om proven.' : 'Inget nytt från Jakob i Prov.';
  return notes.map(n => [noteLine(n), ...(all && n.answer ? [`    Huvudagenten: ${n.answer.text.replace(/\n/g, ' / ')}`] : []), ...(all && !n.read ? ['    (inte läst)'] : [])].join('\n')).join('\n');
}

export async function proofNotes(argv: string[], repo = root) {
  const store = proofNotesStore(repo);
  if (argv[0] === '--chatt') {
    const [, proof, fil, text, flagga, val] = argv;
    if (!text?.trim() || argv.length > 6 || (argv.length !== 4 && (flagga !== '--val' || !CHOICES.includes(val as Choice)))) {
      throw Error('Ange --chatt <prov> <fil eller -> "Hans exakta ord" och eventuellt --val bra eller --val inte-bra.');
    }
    const place = readPlace({proof, file: fil === '-' ? null : fil});
    const current = await store.answer();
    const before = current.notes.find(n => n.proof === place.proof && n.file === place.file);
    const choice = val ? val as Choice : before?.choice ?? null;
    // Lägg till senare återkoppling till samma film och låt en upprepad körning vara ofarlig.
    const citat = cleanText(text);
    const finns = before?.text === citat || before?.text.endsWith('\n\n' + citat) || before?.text.split('\n\n').includes(citat);
    if (finns && choice === before?.choice) { console.log(`Anteckning ${before.id} finns redan.`); return; }
    const quote = before?.text && !finns ? before.text + '\n\n' + citat : before?.text || citat;
    const saved = await store.save({...place, text: quote, choice}, before?.revision ?? current.newRevision, 'chatt');
    console.log(`Sparat från chatten som anteckning ${saved.note?.id}.`);
    return;
  }
  const id = (value: string | undefined) => {
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1) throw Error('Ange anteckningens nummer, till exempel 3.');
    return n;
  };
  if (argv[0] === '--answer') {
    const n = id(argv[1]), text = argv.slice(2).join(' ');
    if (!text.trim()) throw Error('Skriv svaret efter numret: --answer 3 "Text".');
    await store.answerNote(n, text);
    console.log(`Svaret står under anteckning ${n}; den är läst.`);
    return;
  }
  if (argv[0] === '--read') { const n = id(argv[1]); await store.markRead(n); console.log(`Anteckning ${n} är läst.`); return; }
  if (argv.length && argv[0] !== '--alla') throw Error('Okänt val. Utan val: det olästa; --alla, --answer <nr> "<text>", --read <nr>.');
  const {register} = await store.read();
  const all = argv[0] === '--alla';
  const notes = all ? [...register.notes].sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id) : unreadNotes(register);
  console.log(listing(notes, all));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  proofNotes(process.argv.slice(2)).catch(error => { console.error((error as Error).message); process.exitCode = 1; });
}
