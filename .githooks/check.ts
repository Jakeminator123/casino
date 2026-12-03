// The push check of the whole casino repo: .githooks/pre-push runs it on every git push, "npm run check" in a project runs
// it on origin/main..HEAD. Every file the outgoing commits add or change is read as Git stores it (not as the working tree
// has it), and an environment file, media outside the folders the root .gitignore opens for the repo's own (MEDIA_HOME
// below), a file over 5 MB (50 MB for that media), what looks like a key or a path of one computer (a disk, a
// user's folder, a server), or a large text that the root .ignore does not hide from search stops the push. Then the
// pushed commit is checked in a clean copy of it in the system's temp folder: MATT.md against the code, and
// the tests that read what the commits touch (a deleted or renamed file too). Never in the shared working tree, which may
// change meanwhile and may hold files the commit does not have, so a push is never green thanks to a file it does not
// send. Only file names are printed, never a value that matched. Tested in .githooks/check.test.ts.
//
//   node .githooks/check.ts                     the commits of origin/main..HEAD
//   node .githooks/check.ts --range <a>..<b>    another range; a single commit means all of its history
//   node .githooks/check.ts --alla              every file Git has or git add would take, as the working tree holds it (no tests)
//   node .githooks/check.ts --install           core.hooksPath = .githooks, so that git push starts the hook, and an ssh
//                                               that keeps the line to GitHub open while the check runs
//   node .githooks/check.ts --pre-push          the hook: Git's lines on stdin (<local ref> <local sha> <remote ref> <remote sha>)
//   node .githooks/check.ts --tunga-testet      dockans tunga test for HEAD in a clean copy, ahead of the push, when the
//                                               machine is free; a green run is remembered, and the push then skips it
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export type Finding = {level: 'RED' | 'WARN'; path: string; message: string};
/** A file as a commit has it: its name in the repo and its blob. */
export type Change = {path: string; blob: string};

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LIMIT = 5 * 1024 * 1024;
/** The ssh that --install sets for the repo: a sign of life every 20 s, for up to 20 minutes of silence from GitHub. */
const KEEP_ALIVE = 'ssh -o ServerAliveInterval=20 -o ServerAliveCountMax=60';
const ZERO = /^0+$/, OID = /^[0-9a-f]{40,64}$/i;

// A hook gets GIT_DIR and the rest exported relative to where Git started it; every git here reads the repo it is pointed at.
const GIT_VARS = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES'];
const cleanEnv = () => { const env = {...process.env}; for (const key of GIT_VARS) delete env[key]; return env; };
function git(root: string, args: string[], input?: string): Buffer {
  const r = spawnSync('git', args, {cwd: root, env: cleanEnv(), input, maxBuffer: 2 ** 31 - 1});
  if (r.error || r.status !== 0) throw Error(`git ${args[0]}: ${r.error?.message ?? r.stderr.toString().trim()}`);
  return r.stdout;
}
const lines = (out: Buffer) => out.toString('utf8').split('\n').map(s => s.trim()).filter(Boolean);
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const revList = (root: string, args: string[]) => lines(git(root, ['rev-list', ...args]));

// ── What stops ──────────────────────────────────────────────────────────────
// The media and binary types of the repo's .gitignore, and the other media and models the
// projects make (Meshy's and Blender's 3D files, MediaPipe's and Python's model files, the portable Blender's programs).
const MEDIA = /\.(?:mp4|m4v|mov|webm|mkv|avi|wav|mp3|m4a|aac|flac|ogg|png|jpe?g|webp|avif|gif|bmp|tiff?|ico|heic|psd|glb|gltf|fbx|obj|stl|3mf|usdz|blend1?|hdr|exr|pdf|pt|pth|ckpt|onnx|safetensors|tflite|task|npy|npz|zip|7z|rar|gz|tgz|tar|bz2|xz|exe|dll|msi)$/i;
// Next.js reads a site's icons as files from its app folder (studio/app/), so a small one may go in.
const ICON = /(?:^|\/)(?:favicon|icon|apple-icon)\d*\.(?:ico|png)$/i, ICON_LIMIT = 100 * 1024;
// The repo's own media that is used and good belongs in Git (Jakob 2026-12-02: the doll belongs in the repo, and so does
// what is good and used): the doll, the table and the chair as models, what the table is built from, the scene's rooms.
// A folder is opened for it by one line in the root .gitignore, `!/<folder>/**`, and nowhere else; media anywhere else
// still stops. No line opens live-bj/ or a private/ folder: film and pictures of real people never go in (rule 3).
// GitHub warns at 50 MB a file and refuses at 100.
const MEDIA_HOME = /^!\/([A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*)\/\*\*$/, MEDIA_LIMIT = 50 * 1024 * 1024;
const NEVER_MEDIA = /(?:^|\/)(?:live-bj|private)\//i;
/** The folders that a root .gitignore (its text) opens for the repo's own media, each with its closing slash. */
export function mediaHomes(gitignore: string): string[] {
  return gitignore.split(/\r?\n/).map(line => MEDIA_HOME.exec(line.trim())?.[1]).filter((p): p is string => !!p).map(p => `${p}/`).filter(p => !NEVER_MEDIA.test(p));
}
/** Whether the file is media in a folder opened for it. */
const mediaAtHome = (name: string, homes: readonly string[]) => MEDIA.test(path.posix.basename(name)) && !NEVER_MEDIA.test(name) && homes.some(home => name.startsWith(home));
/** The most bytes a file may have: media in its home 50 MB, everything else 5 MB. */
const limitOf = (name: string, homes: readonly string[]) => mediaAtHome(name, homes) ? MEDIA_LIMIT : LIMIT;
const tooLarge = (name: string, homes: readonly string[]): Finding => ({level: 'RED', path: name, message: `Filen är större än ${limitOf(name, homes) / 1024 / 1024} MB.`});
const KEY_FILE = /\.(?:pem|p12|pfx)$/i;
// What a key or token looks like, by service; the last three catch a password in an address and a long value given to a
// name such as api_key or RUNWAY_API_KEY.
const SECRETS: [string, RegExp][] = [
  ['privat nyckel', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['OpenAI- eller Anthropic-nyckel', /\bsk-[A-Za-z0-9_-]{32,}/],
  ['GitHub-token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['Runway-nyckel', /\bkey_[0-9a-f]{64,}/],
  ['Vercel-token', /\b(?:vercel_blob_rw_[A-Za-z0-9]{8,}_[A-Za-z0-9]{20,}|vc[aikpr]_[A-Za-z0-9]{24,})/],
  ['Meshy-nyckel', /\bmsy_[A-Za-z0-9]{24,}/],
  ['AWS-nyckel', /\bAKIA[0-9A-Z]{16}\b/],
  ['Google-nyckel', /\bAIza[0-9A-Za-z_-]{35}/],
  ['Slack-token', /\bxox[abposr]-[0-9A-Za-z-]{10,}/],
  ['Stripe-nyckel', /\b[rs]k_live_[0-9A-Za-z]{20,}/],
  ['lösenord i en databasadress', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?):\/\/[^\s:@/]+:[^\s:@/]{12,}@/],
  ['nyckel i en tilldelning', /(?:api[_-]?key|secret|password|token)\s*[:=]\s*["'][A-Za-z0-9_+/=.-]{24,}["']/i],
  ['nyckel i en miljörad', /^[ \t]*(?:export[ \t]+)?[A-Z][A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD)[ \t]*=[ \t]*["']?[A-Za-z0-9_+/=-]{24,}/m],
];
// The example file of an environment may go in with empty values only (casino/.gitignore lets .env.example through).
const filled = (text: string) => text.split(/\r?\n/).some(line => {
  const assignment = /^\s*(?:export\s+)?[A-Za-z_][\w.-]*\s*=(.*)$/.exec(line);
  return !!assignment && !/^\s*(?:""|'')?\s*(?:#.*)?$/.test(assignment[1]);
});

// ── Paths of one computer ───────────────────────────────────────────────────
// The repo is cloned to any folder on any computer (AGENTS.md, "Git sköter agenten"), so no text names a disk, a user's
// folder or a server: a drive (C:/, D:\, c:\\ as a string in code writes it, file:///E:/), the drive of Git Bash or WSL
// (/c/…, /mnt/d/…), a user's folder on a Mac or in Linux (/Users/…, /home/…) and a share (\\server\…). A variable
// (%USERPROFILE%, $HOME, ~/) names no computer and goes through. Let through by name, in every file: Windows' own folders,
// the same on every Windows (C:/Windows, C:/Program Files, C:/ProgramData), and the made-up names the tests' examples use
// as the user or the first folder (EXAMPLE_NAMES); every other name stops, whosever it is.
const NAME = String.raw`[\p{L}\p{N}_.~$%-]`;
const pathStarts = (sep: string) => new RegExp([
  // A drive. A backslash before the letter is a pattern's (\d:\d), save in a long path (\\?\C:\); and "i:/x/i.test(" in
  // minified code is a pattern too.
  String.raw`(?:(?<![\p{L}\p{N}_\\])|(?<=\?\\{1,2}))[A-Za-z]:(?:${sep}|\/(?!(?:[^\/\\\s"'\x60]|\\.)*\/[dgimsuvy]*\.(?:test|exec)\())(?=${NAME})`,
  String.raw`(?<![\p{L}\p{N}_.~\/:-])\/(?:mnt\/)?[A-Za-z]\/(?=${NAME})`,
  String.raw`(?<![\p{L}\p{N}_.~:-])\/(?:Users|home)\/(?=${NAME})`,
  // A share, as written (\\server\…) or as a string in code or JSON writes it (\\\\server\\…); a pattern's \\s\\S or
  // \\bword\\b is neither.
  String.raw`(?<!\\)(?:\\\\(?=[\p{L}\p{N}][\p{L}\p{N}._$-]+\\(?!\\)${NAME})|\\\\\\\\(?=[\p{L}\p{N}][\p{L}\p{N}._$-]+\\\\(?!\\)${NAME}))`,
].join('|'), 'gu');
// In JSON a lone backslash is always an escape (a note's "Film B:" at the end of a line is followed by the line break's
// backslash and n), and a path's backslash stands doubled there.
const MACHINE_PATH = pathStarts(String.raw`\\+`), MACHINE_PATH_JSON = pathStarts(String.raw`(?:\\\\)+`);
// The made-up names of the tests' examples, the only user or first folder a path may name (the finding's words say them).
const EXAMPLE_NAMES = ['someone', 'x', 'exempel', 'Anna Berg'];
const EXAMPLE = new RegExp(String.raw`^(?:${EXAMPLE_NAMES.join('|')})(?![\p{L}\p{N}_-])`, 'u');
const WINDOWS_OWN = /^C:(?:\\+|\/+)(?:Windows|Program Files(?: \(x86\))?|ProgramData)(?![\p{L}\p{N}_-])/iu;
const USERS = new RegExp(String.raw`^(?:Users|home|Documents and Settings)(?:\\+|\/+|(?!${NAME}))`, 'iu');
const NAMED = new RegExp(`^${NAME}`, 'u');
/** The lines (1 and up) where a text names a disk, a user's folder or a server of one computer; json: the text is JSON. */
export function machinePaths(text: string, json = false): number[] {
  const out = new Set<number>();
  for (const m of text.matchAll(json ? MACHINE_PATH_JSON : MACHINE_PATH)) {
    const at = m.index!;
    if (WINDOWS_OWN.test(text.slice(at, at + 40))) continue;
    // WSL's share of a Linux (\\wsl$\Ubuntu\…) is a root of its own, like a drive. Under the users' folder the user is the
    // name that counts (the folder itself names nobody), else the first folder or the server of a share.
    let rest = text.slice(at + m[0].length);
    const wsl = /^wsl(?:\$|\.localhost)\\+[^\\\s]+\\+/i.exec(rest);
    if (wsl) rest = rest.slice(wsl[0].length);
    const users = USERS.exec(rest), name = users ? rest.slice(users[0].length) : rest;
    if (!NAMED.test(name) || EXAMPLE.test(name)) continue;
    out.add(text.slice(0, at).split('\n').length);
  }
  return [...out];
}

/** A file's content read as UTF-16 by its byte-order mark (FF FE or FE FF), as ripgrep reads it; null without the mark,
 * and for binary content behind it, which ripgrep knows by a zero in what it has read. */
function utf16Of(bytes: Buffer): string | null {
  const text = bytes[0] === 0xff && bytes[1] === 0xfe ? bytes.subarray(2).toString('utf16le')
    : bytes[0] === 0xfe && bytes[1] === 0xff ? Buffer.from(bytes.subarray(2, bytes.length - (bytes.length % 2))).swap16().toString('utf16le') : null;
  return text !== null && !text.slice(0, 4000).includes('\0') ? text : null;
}

/** A file's content as text, as ripgrep reads it: UTF-16 by its byte-order mark, else UTF-8; null for binary content (a
 * zero byte in the first 8000). */
export function textOf(bytes: Buffer): string | null {
  return utf16Of(bytes) ?? (bytes.subarray(0, 8000).includes(0) ? null : bytes.toString('utf8'));
}

/** What stops (RED) or is worth a look (WARN) in one file. A
 * file with a byte-order mark is read both as UTF-8 and as UTF-16: the second reading only adds findings, for the mark may
 * stand before UTF-8 or binary bytes (Windows PowerShell 5.1 writes one, and another program appends). `homes`: the
 * folders opened for the repo's own media (mediaHomes of the root .gitignore); with none, all media stops. */
/**
 * The documents every agent reads first and every agent adds to, and the most lines each may have (and 130 bytes a line
 * on average, so that long lines are no way round it). A longer one is refused, so that whoever adds a line takes out
 * one that no longer holds: the file keeps itself short (Jakob 2026-12-02, when STATUS.md had grown to 401 lines: "alla
 * sådana där filer måste i grunden lösas så att automatiskt det blir självrensande").
 */
export const LONGEST: Readonly<Record<string, number>> = {'STATUS.md': 120, 'AGENTS.md': 150};
/** Whether a document that keeps itself short (LONGEST) is too long as it stands; nothing for any other file. */
export function tooLong(name: string, bytes: Buffer): Finding[] {
  const most = Object.hasOwn(LONGEST, name) ? LONGEST[name] : 0;
  if (!most) return [];
  const text = bytes.toString('utf8'), lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  return lines > most || bytes.length > most * 130 ? [{level: 'RED', path: name, message: `${name} har ${lines} rader och ${bytes.length} byte; högst ${most} rader och ${most * 130} byte. Ta bort det som inte längre gäller (det som är gjort står i Git, hur något fungerar i mappens README) i stället för att lägga till.`}] : [];
}
/** The same for a push: the document as the commit the push ends in has it. Only what is published counts, not a longer version in an earlier outgoing commit. */
export function tooLongAt(root: string, tip: string, paths: string[]): Finding[] {
  return paths.filter(p => Object.hasOwn(LONGEST, p)).flatMap(p => {
    const r = spawnSync('git', ['cat-file', 'blob', `${tip}:${p}`], {cwd: root, env: cleanEnv(), maxBuffer: 2 ** 26});
    return r.status === 0 ? tooLong(p, r.stdout) : [];
  });
}
export function inspectBlob(name: string, bytes: Buffer, homes: readonly string[] = []): Finding[] {
  const out: Finding[] = [], add = (level: Finding['level'], message: string) => out.push({level, path: name, message});
  const text = bytes.toString('utf8'), wide = utf16Of(bytes), binary = bytes.subarray(0, 8000).includes(0);
  const base = path.posix.basename(name), example = base.toLowerCase() === '.env.example', json = /\.jsonl?$/i.test(base);
  const icon = ICON.test(name) && bytes.length <= ICON_LIMIT, home = mediaAtHome(name, homes);
  if (/^\.env/i.test(base) && !example) add('RED', 'En miljöfil får inte publiceras; bara .env.example med tomma värden går in.');
  if (example && filled(text)) add('RED', '.env.example får bara ha tomma värden.');
  if (KEY_FILE.test(base)) add('RED', 'En nyckelfil får inte publiceras.');
  if (MEDIA.test(base) && !icon && !home) add('RED', NEVER_MEDIA.test(name) ? 'Film och bilder av riktiga människor går aldrig in i Git (live-bj/ och private/).'
    : 'Media och binärer går bara in i Git i en mapp som .gitignore i roten öppnar för repots egen media (en rad !/<mapp>/**): det som används och är bra.');
  if (bytes.length > limitOf(name, homes)) out.push(tooLarge(name, homes));
  const secret = SECRETS.find(([, pattern]) => pattern.test(text) || (wide !== null && pattern.test(wide)));
  if (secret) add('RED', `Ser ut som en hemlighet (${secret[0]}); utred utan att skriva ut värdet.`);
  const places = MEDIA.test(base) ? [] : [...new Set([...binary ? [] : machinePaths(text, json), ...wide === null ? [] : machinePaths(wide, json)])].sort((a, b) => a - b);
  if (places.length) add('RED', `En sökväg till en viss dator (en disk, en användares mapp eller en server) på rad ${places.slice(0, 8).join(', ')}${places.length > 8 ? ` och ${places.length - 8} till` : ''}: repot ska gå att klona till valfri mapp på valfri dator. Skriv bara filens namn, eller sökvägen inom repot, och vad den var (till exempel "hans egen bild x.png"). Ett påhittat exempel i ett test använder användaren someone eller x, mappen exempel eller namnet Anna Berg.`);
  if (!out.length && !icon && !home && binary) add('WARN', 'Binärt innehåll; hör filen hemma i Git?');
  return out;
}

// ── What a push brings ──────────────────────────────────────────────────────
/** A pushed ref: the commit it ends in, and the commits it brings that the remote lacks. */
export type Push = {tip: string; commits: string[]};
/** What a push brings, from Git's lines on stdin; a deleted ref, or one that brings no commit, is left out. */
export function outgoing(root: string, stdin: string): Push[] {
  const pushes: Push[] = [];
  for (const line of stdin.split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
    const [, local = '', , remote = ''] = line.split(/\s+/);
    if (!OID.test(local) || !OID.test(remote)) throw Error(`Oväntad rad från Git: ${line}`);
    if (ZERO.test(local)) continue;
    // The remote's commit, when it is here, is where the push starts; a new branch is measured against every remote.
    const known = !ZERO.test(remote) && spawnSync('git', ['cat-file', '-e', `${remote}^{commit}`], {cwd: root, env: cleanEnv()}).status === 0;
    const commits = revList(root, known ? [`${remote}..${local}`] : [local, '--not', '--remotes']);
    if (commits.length) pushes.push({tip: lines(git(root, ['rev-parse', '--verify', `${local}^{commit}`]))[0], commits});
  }
  return pushes;
}

/** What the commits touch: every path they add, change or delete (a rename as both), and the files they bring, each name
 * and content once. A deletion brings no file, and a submodule is none. */
export function changes(root: string, commits: string[]): {paths: string[]; files: Change[]} {
  const paths = new Set<string>(), files = new Map<string, Change>();
  for (const commit of commits) {
    const parts = git(root, ['diff-tree', '-r', '-m', '--root', '--no-commit-id', '--no-renames', '-z', commit]).toString('utf8').split('\0');
    for (let i = 0; i + 1 < parts.length; i += 2) {
      const [, mode, , blob, status] = parts[i].replace(/^:/, '').split(' '), file = parts[i + 1];
      paths.add(file);
      if (status !== 'D' && mode !== '160000' && blob) files.set(`${blob} ${file}`, {path: file, blob});
    }
  }
  return {paths: [...paths], files: [...files.values()]};
}

/** The size of each blob, as Git has it. */
function blobSizes(root: string, blobs: string[]): Map<string, number> {
  const ids = [...new Set(blobs)];
  if (!ids.length) return new Map();
  return new Map(lines(git(root, ['cat-file', '--batch-check'], ids.join('\n') + '\n')).map(line => {
    const [id, , size] = line.split(' ');
    if (!(Number(size) >= 0)) throw Error(`Git saknar filen ${id}.`);
    return [id, Number(size)] as const;
  }));
}

/** The content of each blob up to 5 MB, read from Git in one go; a larger one is left out. */
function readBlobs(root: string, blobs: string[], sizes = blobSizes(root, blobs)): Map<string, Buffer> {
  const ids = [...new Set(blobs)], bytes = new Map<string, Buffer>();
  if (!ids.length) return bytes;
  const small = ids.filter(id => sizes.get(id)! <= LIMIT);
  if (small.length) {
    const raw = git(root, ['cat-file', '--batch'], small.join('\n') + '\n');
    for (let at = 0; at < raw.length;) {
      const end = raw.indexOf(10, at), [id, , size] = raw.subarray(at, end).toString().split(' '), n = Number(size);
      bytes.set(id, raw.subarray(end + 1, end + 1 + n));
      at = end + 2 + n;
    }
  }
  return bytes;
}

/** The findings of the files, each blob read once from Git; one over 5 MB is judged by its name and size only (media in
 * its home may be up to 50 MB). `homes`: the folders opened for the repo's own media. */
export function scan(root: string, files: Change[], homes: readonly string[] = []): Finding[] {
  const sizes = blobSizes(root, files.map(f => f.blob)), bytes = readBlobs(root, files.map(f => f.blob), sizes);
  const found = files.flatMap(f => bytes.has(f.blob) ? inspectBlob(f.path, bytes.get(f.blob)!, homes)
    : [...inspectBlob(f.path, Buffer.alloc(0), homes), ...(sizes.get(f.blob)! > limitOf(f.path, homes) ? [tooLarge(f.path, homes)] : [])]);
  return [...new Map(found.map(f => [`${f.path}\0${f.message}`, f])).values()];
}

/** The folders opened for the repo's own media by the root .gitignore of the commit `tip`; none without the file. */
export function mediaHomesAt(root: string, tip: string): string[] {
  const r = spawnSync('git', ['cat-file', 'blob', `${tip}:.gitignore`], {cwd: root, env: cleanEnv()});
  return r.status === 0 ? mediaHomes(r.stdout.toString('utf8')) : [];
}

// ── What the search would choke on ──────────────────────────────────────────
// A text over 300 kB, or with a line over 20 000 characters (machine data, mostly), is hidden from search by the root
// .ignore, so that no search returns a huge line (AGENTS.md, "Sökningen"). The .ignore decides as Git reads it, negations
// too; a file that only .gitignore hides counts as shown (none of those is in Git).
const HEAVY = 300 * 1024, LONG_LINE = 20_000;
/** What makes a text too heavy for the search ("412 kB", "en rad på 31207 tecken"), or '' when nothing does; media and
 * binary content are no text, UTF-16 with its byte-order mark is. */
export function heaviness(name: string, bytes: Buffer): string {
  if (MEDIA.test(path.posix.basename(name)) || textOf(bytes.subarray(0, 8000)) === null) return '';
  if (bytes.length > HEAVY) return `${Math.ceil(bytes.length / 1024)} kB`;
  if (bytes.length <= LONG_LINE) return '';
  let longest = 0;
  for (const line of textOf(bytes)!.split('\n')) longest = Math.max(longest, line.replace(/\r$/, '').length);
  return longest > LONG_LINE ? `en rad på ${longest} tecken` : '';
}

/** The paths that the patterns of a .ignore (its text) hide. Git reads them in an empty repo of its own, so that no
 * .gitignore or local exclude weighs in, and with case as ripgrep reads it: Rorelse.json is not rorelse.json, also on
 * Windows, where Git by itself would read them as the same. */
export function hiddenBy(ignore: string, paths: string[]): Set<string> {
  if (!paths.length) return new Set();
  const repo = mkdtempSync(path.join(tmpdir(), 'casino-ignore-'));
  try {
    git(repo, ['init', '--quiet']);
    const patterns = path.join(repo, '.git', 'sokningen.ignore');
    writeFileSync(patterns, ignore);
    const r = spawnSync('git', ['-c', `core.excludesFile=${patterns.replaceAll('\\', '/')}`, '-c', 'core.ignoreCase=false', 'check-ignore', '--no-index', '--stdin', '-z'],
      {cwd: repo, env: cleanEnv(), input: paths.join('\0') + '\0'});
    if (r.error || (r.status !== 0 && r.status !== 1)) throw Error(`git check-ignore: ${r.error?.message ?? r.stderr.toString().trim()}`);
    return new Set(r.stdout.toString('utf8').split('\0').filter(Boolean));
  } finally { rmSync(repo, {recursive: true, force: true}); }
}

/** A finding for each heavy text that the .ignore (its text) does not hide. */
export function heavyFiles(ignore: string, files: {path: string; bytes: Buffer}[]): Finding[] {
  const heavy = files.map(f => ({path: f.path, why: heaviness(f.path, f.bytes)})).filter(f => f.why);
  const hidden = hiddenBy(ignore, heavy.map(f => f.path));
  return heavy.filter(f => !hidden.has(f.path)).map(f => ({level: 'RED', path: f.path,
    message: `Stor text (${f.why}) som sökningen inte döljer, så varje sökning vadar igenom den. Lägg in filen i .ignore i roten med en rad om vad den är, eller gör den mindre.`}));
}

/** The heavy texts among the touched paths as the commit `tip` has them (a deleted one is gone), against its .ignore. A
 * push that changes .ignore can bring back into search what it hid, so then every file of the commit is weighed. */
export function heavyAt(root: string, tip: string, paths: string[]): Finding[] {
  const every = paths.includes('.ignore'), wanted = new Set(paths);
  const entries = git(root, ['ls-tree', '-r', '-l', '-z', '--full-tree', tip]).toString('utf8').split('\0').filter(Boolean)
    .map(entry => { const tab = entry.indexOf('\t'), [, type, blob, size] = entry.slice(0, tab).split(/ +/); return {path: entry.slice(tab + 1), type, blob, size: Number(size)}; })
    // A file of no more bytes than a long line has characters cannot hold one.
    .filter(e => e.type === 'blob' && (every || wanted.has(e.path)) && e.size > LONG_LINE && e.size <= LIMIT);
  if (!entries.length) return [];
  const bytes = readBlobs(root, entries.map(e => e.blob)), ignore = spawnSync('git', ['cat-file', 'blob', `${tip}:.ignore`], {cwd: root, env: cleanEnv()});
  return heavyFiles(ignore.status === 0 ? ignore.stdout.toString('utf8') : '', entries.map(e => ({path: e.path, bytes: bytes.get(e.blob)!})));
}

// ── The tests ───────────────────────────────────────────────────────────────
/** A test run: its name, the folder it runs in (from the checkout's root), the command, and what it is told in its environment. */
/** A test command the check runs; why: what the output says of it, as when it runs without the heavy doll test. */
export type Run = {name: string; dir: string; command: string; env?: Record<string, string>; why?: string};
// What the repo's tests (the root's "npm test": every folder's tester/) read: the folders whose code, contracts and
// data they hold (dockan/, standarden/, filmen/, spelmotorn/, scenen/, domen/, lagret/, studion/, live-bj/, personen/),
// the root's code and package files (start.ts, tsconfig.json, package.json and its lock), the ignore files that
// lagret/karta.ts is held against, slask.ts (studion/tester/stada.test.ts)
// and .gitattributes, which decides how every file is checked out. No test reads a document
// (*.md). The check's own tests read .gitattributes too.
const TESTS_READ = /^(?:(?:dockan|standarden|filmen|spelmotorn|scenen|domen|lagret|studion|live-bj|personen)\/.|(?:start\.ts|tsconfig\.json|package\.json|package-lock\.json|\.ignore|\.gitignore|\.gitattributes|slask\/slask\.ts)$)/;
// The slowest test by far (dockan/tester/persondocka.test.ts builds a whole person's collection of motions; nine tenths of
// a check, four to thirteen minutes on the evening of 2026-12-02) reads the doll's body and build (dockan/kropp/,
// dockan/verktyg/), the collections and anchors it builds from (dockan/rorelser/), the lifts (live-bj/data/), the
// measures' code (standarden/*.ts) and the people's files (personen/personer/). A push that touches none of it, nor the
// packages, nor this check, tells the tests so in their environment (WITHOUT_DOLL_BUILD), and that test passes itself
// over with a word. Every other test runs in every push that calls for the repo's tests.
export const DOLL_BUILD = /^(?:dockan\/(?:kropp|verktyg|rorelser)\/.|dockan\/bygge\/modeller\/docka\/.|dockan\/tester\/persondocka\.test\.ts$|live-bj\/data\/.|standarden\/[^/]+\.ts$|personen\/personer\/.|\.githooks\/.|(?:tsconfig\.json|package\.json|package-lock\.json|\.gitattributes)$)/;
export const WITHOUT_DOLL_BUILD = 'CASINO_PUSH_UTAN_DOCKBYGGET';
/** The tests the touched paths call for: .githooks/ its own, and the root's "npm test" for what the repo's tests read. */
export function testRuns(paths: string[]): Run[] {
  const code = paths.filter(p => !/\.md$/i.test(p));
  return [
    ...code.some(p => p.startsWith('.githooks/') || p === '.gitattributes') ? [{name: '.githooks', dir: '.', command: 'node --test .githooks/*.test.ts'}] : [],
    ...code.some(p => TESTS_READ.test(p)) ? [{name: 'repot', dir: '.', command: 'npm test', ...(code.some(p => DOLL_BUILD.test(p)) ? {} : {env: {[WITHOUT_DOLL_BUILD]: '1'}, why: 'utan dockans tunga test: pushen rör inget av det den läser'})}] : [],
  ];
}

// The heavy test runs once for each content of what it reads, never twice for the same (Jakob 2026-12-03: "Se till att det
// där tunga docktestet görs väldigt sällan, eller smartare"). What it reads: the test file and every local module it
// imports, step by step (importsOf; standarden/space.ts and table-live.ts, not the light in standard.ts), the data it
// opens (DOLL_DATA: the collections and anchors, the lifts, the people's files, the register of the person dolls), the
// package lock, tsconfig and .gitattributes, and Node's version. A green run is remembered by that fingerprint in the main
// checkout's .runtime/kontrollen/tunga-testet.json (shared by every worktree, never in Git); a push whose fingerprint is
// remembered skips the test with a word, also when it touches DOLL_BUILD. --tunga-testet runs it ahead for HEAD.
export const DOLL_TEST = 'dockan/tester/persondocka.test.ts';
export const DOLL_DATA = /^(?:dockan\/rorelser\/.|dockan\/bygge\/modeller\/docka\/.|live-bj\/data\/.|personen\/personer\/.|dockan\/kropp\/persondockor\.ts$|tsconfig\.json$|package-lock\.json$|\.gitattributes$)/;
const IMPORT = /(?:^|[\s;])(?:import|export)\s[^'";]*?from\s*['"](\.{1,2}\/[^'"]+?\.ts)['"]|import\(\s*['"](\.{1,2}\/[^'"]+?\.ts)['"]\s*\)|^\s*import\s*['"](\.{1,2}\/[^'"]+?\.ts)['"]/gm;
/** The local modules the file `file` (a path from the repo's root) imports, as paths from the root: ./ and ../ to .ts. */
export function importsOf(file: string, text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(IMPORT)) found.add(path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1] ?? m[2] ?? m[3])));
  return [...found];
}
/** The fingerprint of what the heavy test reads, from a commit's files (path → blob) and a reading of a file's text there;
 * null when the commit has no such test. */
export function dollFingerprint(blobs: ReadonlyMap<string, string>, read: (file: string) => string, node = process.version): string | null {
  if (!blobs.has(DOLL_TEST)) return null;
  const seen = new Set<string>(), todo = [DOLL_TEST];
  while (todo.length) {
    const file = todo.pop()!;
    if (seen.has(file) || !blobs.has(file)) continue;
    seen.add(file);
    todo.push(...importsOf(file, read(file)));
  }
  for (const p of blobs.keys()) if (DOLL_DATA.test(p)) seen.add(p);
  const hash = createHash('sha256').update(`node ${node}\n`);
  for (const p of [...seen].sort()) hash.update(`${blobs.get(p)} ${p}\n`);
  return hash.digest('hex');
}
/** The same at the commit `tip` of the repo at `root`, read as Git has it there. */
export function dollFingerprintAt(root: string, tip: string): string | null {
  const blobs = new Map<string, string>();
  for (const entry of git(root, ['ls-tree', '-r', '-z', tip]).toString('utf8').split('\0').filter(Boolean)) {
    const tab = entry.indexOf('\t'), meta = entry.slice(0, tab).split(' ');
    if (meta[1] === 'blob') blobs.set(entry.slice(tab + 1), meta[2]);
  }
  return dollFingerprint(blobs, file => git(root, ['cat-file', 'blob', blobs.get(file)!]).toString('utf8'));
}
/** One green run of the heavy test: the fingerprint of what it read, the commit and when. */
export type GreenRun = {fingeravtryck: string; commit: string; datum: string};
const MEMO_ABOUT = 'Dockans tunga test (.githooks/check.ts, DOLL_TEST): indata som har gått igenom, per fingeravtryck av det testet läser. Skrivs av kontrollen, aldrig för hand; tas filen bort körs testet nästa gång det behövs.';
/** Where the green runs are remembered: the main checkout's .runtime/, which every worktree of the repo shares. */
export function memoFile(root: string): string {
  const common = lines(git(root, ['rev-parse', '--path-format=absolute', '--git-common-dir']))[0];
  return path.join(path.dirname(common), '.runtime', 'kontrollen', 'tunga-testet.json');
}
/** The green run with this fingerprint, or null (also when the file is missing or cannot be read). */
export function greenBefore(file: string, fingerprint: string): GreenRun | null {
  try { return (JSON.parse(readFileSync(file, 'utf8')).grona as GreenRun[]).find(g => g.fingeravtryck === fingerprint) ?? null; } catch { return null; }
}
/** Remembers a green run, newest first, the last 50. */
export function rememberGreen(file: string, fingerprint: string, commit: string, now = new Date()): void {
  let earlier: GreenRun[] = [];
  try { earlier = JSON.parse(readFileSync(file, 'utf8')).grona ?? []; } catch {}
  const grona = [{fingeravtryck: fingerprint, commit, datum: now.toISOString()}, ...earlier.filter(g => g.fingeravtryck !== fingerprint)].slice(0, 50);
  mkdirSync(path.dirname(file), {recursive: true});
  writeFileSync(file, `${JSON.stringify({om: MEMO_ABOUT, grona}, null, 1)}\n`);
}
/** Sets the repo's run to skip the heavy test when what it reads at `tip` has gone through before; returns the
 * fingerprint to remember after a green run, or null when there is none to remember. */
export function skipWhenGreen(runs: Run[], fingerprint: string | null, before: GreenRun | null): string | null {
  const repo = runs.find(r => r.name === 'repot' && !r.env?.[WITHOUT_DOLL_BUILD]);
  if (!repo || !fingerprint) return null;
  if (!before) return fingerprint;
  repo.env = {...repo.env, [WITHOUT_DOLL_BUILD]: '1'};
  repo.why = `utan dockans tunga test: det den läser är detsamma som när den gick igenom (${before.commit.slice(0, 7)}, ${before.datum.slice(0, 16).replace('T', ' ')})`;
  return null;
}

/** How the working tree at `root` differs from the commit `tip`, as a sentence for the output, or '' when it does not:
 * another commit is checked out, or a tracked file is changed or deleted (in the index too), or a new file is there that
 * Git does not ignore. Only said; the tests run in a clean copy either way. */
export function differs(root: string, tip: string): string {
  let head = '';
  try { head = lines(git(root, ['rev-parse', '--verify', '--quiet', 'HEAD']))[0] ?? ''; } catch {}
  if (head !== tip) return `Här är en annan commit än ${tip.slice(0, 7)} utcheckad.`;
  const changed: string[] = [], deleted: string[] = [], fresh: string[] = [];
  const status = git(root, ['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames']).toString('utf8');
  for (const entry of status.split('\0').filter(Boolean)) {
    const xy = entry.slice(0, 2), name = entry.slice(3);
    (xy === '??' || xy[0] === 'A' ? fresh : xy.includes('D') ? deleted : changed).push(name);
  }
  const all = [...changed, ...deleted, ...fresh];
  if (!all.length) return '';
  const kinds = ([[changed, 'ändrad fil', 'ändrade filer'], [deleted, 'borttagen fil', 'borttagna filer'], [fresh, 'ny fil', 'nya filer']] as const)
    .filter(([names]) => names.length).map(([names, one, many]) => count(names.length, one, many));
  const said = kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} och ${kinds.at(-1)}` : kinds[0];
  return `Arbetsträdet har ändringar som inte följer med pushen och inte prövas: ${said} (${all.slice(0, 5).join(', ')}${all.length > 5 ? ` och ${all.length - 5} till` : ''}).`;
}

// What the tests load that Git does not have; a clean copy borrows what the checkout has of it by a link: the repo's
// packages (the root's package.json: three, sharp), the studio's, and the measurement's Python (MediaPipe, OpenCV), which
// personen/ny_dealer.py runs in and its step 6 compares the doll's frames with (personen/tester/kamera.test.ts).
export const DEPENDENCIES = ['node_modules', 'studion/sidor/node_modules', 'live-bj/python/.venv'];
const COPY = 'casino-kontrollen-', STALE = 2 * 60 * 60 * 1000;
const isLink = (file: string) => { try { return lstatSync(file).isSymbolicLink(); } catch { return false; } };
// The temp folder as the file system names it, whatever TEMP says (a short 8.3 name, a link on the way).
const tempFolder = () => realpathSync.native(tmpdir());
const named = (dir: string) => { let full = path.resolve(dir); try { full = realpathSync.native(full); } catch {} return process.platform === 'win32' ? full.toLowerCase() : full; };

/** Runs `work` in a clean checkout of `commit` (a detached git worktree in the system's temp folder) with the dependencies
 * linked from the checkout at `root` (a junction on Windows), and removes the copy after: the links first, then the
 * checkout. What earlier runs left is removed first. */
export function inCleanCopy<T>(root: string, commit: string, work: (dir: string) => T, say: (line: string) => void = console.log): T {
  for (const old of leftovers(root)) if (old.age > STALE) removeCopy(root, old.dir, say);
  const dir = mkdtempSync(path.join(tempFolder(), COPY)), hold = () => {};
  process.on('SIGINT', hold); // Ctrl+C stops the tests, not the removal after them.
  try {
    git(root, ['worktree', 'add', '--quiet', '--detach', dir, commit]);
    for (const dependency of DEPENDENCIES) {
      const from = path.join(root, dependency), link = path.join(dir, dependency);
      if (existsSync(from) && existsSync(path.dirname(link)) && !existsSync(link)) symlinkSync(realpathSync(from), link, process.platform === 'win32' ? 'junction' : 'dir');
    }
    return work(dir);
  } finally {
    removeCopy(root, dir, say);
    process.off('SIGINT', hold);
  }
}

/** What earlier runs left, with its age: every folder of a copy's name in the temp folder (also one Git has let go of, when
 * its removal failed), and every copy Git still keeps, also one whose folder is gone or that a killed git worktree add left
 * locked as initializing. The age is that of the copy's .git file, else of its folder; a copy without either is old. */
function leftovers(root: string): {dir: string; age: number}[] {
  const temp = tempFolder(), found = new Map<string, string>();
  for (const name of readdirSync(temp)) if (name.startsWith(COPY)) found.set(named(path.join(temp, name)), path.join(temp, name));
  for (const l of lines(git(root, ['worktree', 'list', '--porcelain']))) {
    const dir = l.startsWith('worktree ') ? path.resolve(l.slice('worktree '.length)) : '';
    if (dir && path.basename(dir).startsWith(COPY) && (!existsSync(dir) || named(path.dirname(dir)) === named(temp))) found.set(named(dir), dir);
  }
  const made = (dir: string) => { for (const file of [path.join(dir, '.git'), dir]) { try { return statSync(file).mtimeMs; } catch {} } return 0; };
  return [...found.values()].map(dir => ({dir, age: Date.now() - made(dir)}));
}

const dropLink = (link: string) => { try { unlinkSync(link); } catch { rmdirSync(link); } };
/** Why Git keeps the worktree at `dir` locked ('' for a lock without a reason), or null when it is not locked. */
function lockOf(root: string, dir: string): string | null {
  let at = false;
  for (const l of lines(git(root, ['worktree', 'list', '--porcelain']))) {
    if (l.startsWith('worktree ')) at = named(l.slice('worktree '.length)) === named(dir);
    else if (at && (l === 'locked' || l.startsWith('locked '))) return l.slice('locked '.length);
  }
  return null;
}

/** Removes a clean copy: the links first (never what they point at), then the checkout and Git's note of it, also of one
 * that a killed git worktree add left locked as initializing. Only the check's own copies, by name, and never one that
 * somebody locked. Whether it went: while a link is left the copy stays, and a removal that fails is said; both are tried
 * again the next time. `drop` removes one link. */
export function removeCopy(root: string, dir: string, say: (line: string) => void, drop: (link: string) => void = dropLink): boolean {
  if (!path.basename(dir).startsWith(COPY)) { say(`[VARNING] ${dir} är ingen av kontrollens kopior (de heter ${COPY}…) och rörs inte.`); return false; }
  const lock = lockOf(root, dir);
  if (lock !== null && lock !== 'initializing') { say(`[VARNING] Den tillfälliga kopian ${dir} är låst (${lock || 'utan skäl'}) och rörs inte: git worktree unlock släpper den.`); return false; }
  const links = DEPENDENCIES.map(dependency => path.join(dir, dependency));
  for (const link of links.filter(isLink)) { try { drop(link); } catch {} }
  const left = links.filter(isLink);
  if (left.length) { say(`[VARNING] Den tillfälliga kopian ${dir} är kvar: länken ${left.join(' och ')} gick inte att ta bort. Kontrollen försöker igen nästa gång; tar du bort den för hand, ta bort länken först, inte det den pekar på.`); return false; }
  // Two --force remove one locked as initializing too; one Git does not know is left to the line after.
  spawnSync('git', ['worktree', 'remove', '--force', '--force', dir], {cwd: root, env: cleanEnv()});
  try { rmSync(dir, {recursive: true, force: true}); } catch (error) {
    say(`[VARNING] Den tillfälliga kopian ${dir} kunde inte tas bort helt (${(error as Error).message}). Kontrollen försöker igen nästa gång.`);
    return false;
  }
  return true;
}

/** Where the measures' printout and the tool that writes it lie, from the repo's root. */
export const MATT = {tool: 'standarden/matt.ts', printout: 'standarden/MATT.md'};
/** Whether the commit in the copy `dir` holds the printout of its own code: MATT.md, which matt.ts writes from the measures
 * where they stand in the code. The check never writes it: the copy goes away, and the shared working tree is not the
 * commit. A printout whose tool is gone is red, not skipped: a later move of the tool then shows here. */
function printout(dir: string, short: string, say: (line: string) => void): boolean {
  const told = (r: {stdout: string; stderr: string}) => { const out = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim(); if (out) say(out); };
  if (existsSync(path.join(dir, MATT.tool))) {
    const r = spawnSync(process.execPath, [MATT.tool, '--kolla'], {cwd: dir, env: cleanEnv(), encoding: 'utf8'});
    if (r.status !== 0) { told(r); say(`Rött: ${MATT.printout} i commiten ${short} stämmer inte med måtten i koden. Kör node ${MATT.tool}, committa ${MATT.printout} och pusha igen.`); return false; }
  } else if (existsSync(path.join(dir, MATT.printout))) {
    say(`Rött: commiten ${short} har ${MATT.printout} men inte ${MATT.tool} som skriver den: utskriften kan inte prövas. Har verktyget flyttat ska vägen i .githooks/check.ts (MATT) följa med.`); return false;
  }
  return true;
}

/** Checks the pushed commit `tip` in a clean copy of it: its printout (standarden/MATT.md), then the tests it calls for. How
 * the working tree differs is only said. */
export function checkAt(root: string, tip: string, runs: Run[], say: (line: string) => void = console.log): boolean {
  const why = differs(root, tip), short = tip.slice(0, 7);
  say(`Commiten ${short} kontrolleras i en ren kopia i en tillfällig mapp: bara det som pushas prövas.${why ? ` ${why}` : ''}`);
  return inCleanCopy(root, tip, top => printout(top, short, say) && runs.every(r => {
    say(`Testerna i ${r.name}: ${r.command}${r.why ? ` (${r.why})` : r.env?.[WITHOUT_DOLL_BUILD] ? ' (utan dockans tunga test)' : ''}`);
    const done = spawnSync(r.command, {cwd: path.join(top, r.dir), env: {...cleanEnv(), ...r.env}, shell: true, stdio: 'inherit'});
    if (done.status !== 0) say(`Rött: testerna i ${r.name} gick inte igenom.`);
    return done.status === 0;
  }), say);
}

function main(argv: string[]): number {
  if (argv.includes('--install')) {
    let before = '';
    try { before = lines(git(ROOT, ['config', '--get', 'core.hooksPath']))[0] ?? ''; } catch {}
    git(ROOT, ['config', '--local', 'core.hooksPath', '.githooks']);
    console.log(`core.hooksPath är .githooks (förut ${before || 'inget'}): git push kör nu .githooks/pre-push för hela repot.`);
    // Git opens the line to GitHub before it starts the hook, and the line then stands idle while the check runs its
    // tests. On 2026-12-02 two green checks of 387 and 577 s ended with nothing pushed; with signs of life on the line a
    // check of 241 s landed. An ssh command someone has set is left as it is.
    let ssh = '';
    try { ssh = lines(git(ROOT, ['config', '--get', 'core.sshCommand']))[0] ?? ''; } catch {}
    if (!ssh) { git(ROOT, ['config', '--local', 'core.sshCommand', KEEP_ALIVE]); console.log(`core.sshCommand är "${KEEP_ALIVE}": linjen till GitHub hålls öppen medan kontrollen går.`); }
    else if (!/ServerAliveInterval/i.test(ssh)) console.log(`core.sshCommand är redan "${ssh}" och lämnas som den är. Utan -o ServerAliveInterval=20 kan linjen till GitHub dö medan kontrollen går, och då kommer ingenting upp fast kontrollen är grön.`);
    return 0;
  }
  if (argv.includes('--alla')) {
    // Every file Git has, and every new one that git add would take (not ignored), as the working tree holds it now (a file
    // deleted there is skipped): a sweep of the whole repo, after a new rule here or before a commit. Only what stops is
    // looked at; no tests.
    const names = [...new Set(git(ROOT, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']).toString('utf8').split('\0').filter(Boolean))];
    const heavy: {path: string; bytes: Buffer}[] = [];
    let homes: string[] = [];
    try { homes = mediaHomes(readFileSync(path.join(ROOT, '.gitignore'), 'utf8')); } catch {}
    const found = names.flatMap(name => {
      let bytes: Buffer;
      try { bytes = readFileSync(path.join(ROOT, name)); } catch { return []; }
      if (bytes.length > LIMIT) return [...inspectBlob(name, bytes.subarray(0, 0), homes), ...(bytes.length > limitOf(name, homes) ? [tooLarge(name, homes)] : [])];
      if (heaviness(name, bytes)) heavy.push({path: name, bytes});
      return [...inspectBlob(name, bytes, homes), ...tooLong(name, bytes)];
    });
    let ignore = '';
    try { ignore = readFileSync(path.join(ROOT, '.ignore'), 'utf8'); } catch {}
    const findings = [...found, ...heavyFiles(ignore, heavy)].filter(f => f.level === 'RED');
    console.log(`Kontrollen av alla ${names.length} filer som Git har eller som git add skulle ta med, som de ligger i arbetsträdet nu.`);
    for (const f of findings) console.log(`[RÖD] ${f.path}: ${f.message}`);
    console.log(findings.length ? `Rött: ${findings.length} fynd. Rätta orsaken i filerna ovan.` : 'Grönt: inget stoppar.');
    return findings.length ? 1 : 0;
  }
  if (argv.includes('--tunga-testet')) {
    // Ahead of a push, when the machine is free: the heavy test alone for HEAD, in a clean copy, and remembered when green.
    const tip = lines(git(ROOT, ['rev-parse', '--verify', 'HEAD^{commit}']))[0], fingerprint = dollFingerprintAt(ROOT, tip), memo = memoFile(ROOT);
    if (!fingerprint) { console.log(`${DOLL_TEST} finns inte i HEAD: inget att köra.`); return 1; }
    const before = greenBefore(memo, fingerprint);
    if (before) { console.log(`Dockans tunga test har redan gått igenom med samma indata (${before.commit.slice(0, 7)}, ${before.datum.slice(0, 16).replace('T', ' ')}): inget att köra.`); return 0; }
    console.log(`Dockans tunga test körs för ${tip.slice(0, 7)} i en ren kopia. Går det igenom kommer kontrollen ihåg det, och pushen hoppar över det.`);
    const ok = inCleanCopy(ROOT, tip, top => spawnSync(`node --test ${DOLL_TEST}`, {cwd: top, env: cleanEnv(), shell: true, stdio: 'inherit'}).status === 0);
    if (ok) rememberGreen(memo, fingerprint, tip);
    console.log(ok ? 'Grönt: kontrollen kommer ihåg det.' : 'Rött: dockans tunga test gick inte igenom.');
    return ok ? 0 : 1;
  }
  let pushes: Push[], what: string;
  if (argv.includes('--pre-push')) [pushes, what] = [outgoing(ROOT, readFileSync(0, 'utf8')), 'pushen'];
  else {
    const at = argv.indexOf('--range'), range = at >= 0 ? argv[at + 1] ?? '' : 'origin/main..HEAD';
    if (!range || range.startsWith('-')) throw Error('Använd: node .githooks/check.ts [--range <a>..<b>]');
    // The commit the range ends in is the one that would be pushed (a..b ends in b, a.. in HEAD).
    const commits = revList(ROOT, [range]), end = range.includes('..') ? range.slice(range.lastIndexOf('..') + 2) || 'HEAD' : range;
    [pushes, what] = [commits.length ? [{tip: lines(git(ROOT, ['rev-parse', '--verify', `${end}^{commit}`]))[0], commits}] : [], range];
  }
  const touched = pushes.map(p => ({...p, ...changes(ROOT, p.commits)}));
  const commits = new Set(touched.flatMap(p => p.commits)), paths = new Set(touched.flatMap(p => p.paths));
  if (!commits.size) { console.log(`Inga utgående commits (${what}): inget att kontrollera.`); return 0; }
  // Each push is read against the .gitignore of the commit it ends in: that is where its media's homes are opened.
  const found = [...touched.flatMap(p => scan(ROOT, p.files, mediaHomesAt(ROOT, p.tip))), ...touched.flatMap(p => heavyAt(ROOT, p.tip, p.paths)), ...touched.flatMap(p => tooLongAt(ROOT, p.tip, p.paths))];
  const findings = [...new Map(found.map(f => [`${f.path}\0${f.message}`, f])).values()];
  console.log(`Kontrollen: ${count(commits.size, 'commit', 'commits')} som rör ${count(paths.size, 'fil', 'filer')} (${what}).`);
  for (const f of findings) console.log(`[${f.level === 'RED' ? 'RÖD' : 'VARNING'}] ${f.path}: ${f.message}`);
  if (findings.some(f => f.level === 'RED')) { console.log('Rött: det här får inte pushas. Ta bort det röda ur commitarna; hoppa inte över kontrollen.'); return 1; }
  // Each pushed ref is checked as it ends, once per commit it ends in, with the tests of all it touches.
  const ends = new Map<string, string[]>(), ran = new Set<string>();
  for (const p of touched) ends.set(p.tip, [...ends.get(p.tip) ?? [], ...p.paths]);
  for (const [tip, touches] of ends) {
    const runs = testRuns(touches);
    // The heavy test only when what it reads has not gone through before (skipWhenGreen), and remembered when it goes.
    const heavy = runs.some(r => r.name === 'repot' && !r.env?.[WITHOUT_DOLL_BUILD]), memo = heavy ? memoFile(ROOT) : '';
    const fingerprint = heavy ? dollFingerprintAt(ROOT, tip) : null;
    const remember = skipWhenGreen(runs, fingerprint, fingerprint ? greenBefore(memo, fingerprint) : null);
    if (!checkAt(ROOT, tip, runs)) return 1;
    if (remember) rememberGreen(memo, remember, tip);
    for (const r of runs) ran.add(r.name);
  }
  console.log(`Grönt: inget stoppar${ran.size ? `, och testerna i ${[...ran].join(' och ')} gick igenom` : '; inga tester berördes'}.`);
  return 0;
}

const entry = process.argv[1] ? path.resolve(process.argv[1]).toLowerCase() : '';
if (entry === fileURLToPath(import.meta.url).toLowerCase()) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (error) { console.error(`[RÖD] ${(error as Error).message}`); process.exitCode = 1; }
}
