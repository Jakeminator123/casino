// Skyddar: publiceringsskyddet – kontrollen före push stoppar nycklar, .env-filer, media, stora filer, stor text som
// sökningen inte döljer och sökvägar till en viss dator, och kör de tester som läser det som pushas, på det som pushas.
// The push check (.githooks/check.ts): what stops, what goes through, which commits a push brings, which tests they call
// for and where those run.
import test, {type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, unlinkSync, utimesSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DEPENDENCIES, DOLL_TEST, LONGEST, MATT, WITHOUT_DOLL_BUILD, tooLong, tooLongAt, changes, differs, dollFingerprint, greenBefore, heavyAt, heavyFiles, heaviness, hiddenBy, checkAt, importsOf, inCleanCopy, inspectBlob, machinePaths, mediaHomes, mediaHomesAt, outgoing, rememberGreen, removeCopy, scan, skipWhenGreen, testRuns} from './check.ts';

// Each fake key is put together here, so that this file never looks like one to the check.
const KEYS = [
  'gh' + 'p_' + 'A1b2C3d4'.repeat(5),
  's' + 'k-proj-' + 'x9'.repeat(24),
  'key' + '_' + 'ab12'.repeat(32),
  'vercel_blob_rw_' + 'Store123' + '_' + 'Q'.repeat(30),
  'ms' + 'y_' + 'M'.repeat(36),
  '-----BEGIN ' + 'PRIVATE KEY-----',
];
const red = (name: string, body: string | Buffer) => inspectBlob(name, Buffer.isBuffer(body) ? body : Buffer.from(body)).filter(f => f.level === 'RED');

test('a key, an environment file, a filled example, media, a key file and a large file stop', () => {
  for (const key of KEYS) {
    const found = red('src/settings.ts', `export const value = '${key}';\n`);
    assert.equal(found.length, 1, key.slice(0, 6));
    assert.ok(found[0].message.includes('hemlighet') && !found[0].message.includes(key), 'the finding names the kind, never the value');
  }
  assert.equal(red('docs/x.txt', 'RUNWAY_API_KEY=' + 'r'.repeat(30) + '\n').length, 1, 'a filled line of an environment');
  for (const name of ['.env', 'filmen/.env.local', 'personen/.ENV.production']) assert.equal(red(name, '').length, 1, name);
  assert.equal(red('dockan/bygge/.env.example', 'OPENAI_API_KEY=\nMESHY_API_KEY=abc\n').length, 1, 'an example with a value');
  for (const name of ['assets/a.mp4', 'output/dealer.glb', 'x/photo.JPG', 'models/hand.task', 'tools/blender.zip', 'cert.pem']) assert.equal(red(name, 'x').length, 1, name);
  assert.equal(red('studio/app/favicon.ico', Buffer.alloc(200 * 1024)).length, 1, 'an icon over the icon limit is media');
  assert.ok(red('data/big.json', Buffer.alloc(5 * 1024 * 1024 + 1, 'a')).some(f => f.message.includes('5 MB')));
});

test('an example with empty values, ordinary code, a small icon and the check itself go through', () => {
  assert.deepEqual(red('dockan/bygge/.env.example', '# Nycklar\nOPENAI_API_KEY=\nANTHROPIC_API_KEY_FOR_THE_BOT=""\nexport RUNWAY_API_KEY= # tom\n'), []);
  assert.deepEqual(red('src/a.ts', 'const key = process.env.OPENAI_API_KEY;\nconst token = "kort";\nexport const ask = "sk-" + id;\n'), []);
  assert.deepEqual(red('studio/app/favicon.ico', Buffer.alloc(4000)), []);
  assert.deepEqual(red('studio/app/icon.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>'), []);
  for (const file of ['check.ts', 'check.test.ts', 'pre-push']) assert.deepEqual(red(`.githooks/${file}`, readFileSync(new URL(file, import.meta.url))), [], file);
  assert.deepEqual(inspectBlob('tools/x.bin', Buffer.from([1, 0, 2])).map(f => f.level), ['WARN'], 'unknown binary content is only a warning');
});

// Each real-looking path is put together here as well (a user kalle, a folder jobb, a server nas: no example names), so
// that this file never holds one.
const PATHS = [
  'C:' + '/Users/' + 'kalle/x.png',
  'D:' + '\\' + 'jobb\\film.mp4',
  'c:' + '\\\\' + 'jobb\\\\x',
  'file:///' + 'E:' + '/jobb/x.json',
  '/c/' + 'Users/kalle/dev',
  '/d/' + 'jobb/tmp',
  '/mnt/d/' + 'jobb/x',
  '/Users/' + 'kalle/Desktop',
  '/home/' + 'kalle/x',
  '\\\\' + 'nas\\media\\x.mp4',
  '\\\\\\\\' + 'nas\\\\media',
  '\\\\?\\' + 'D:' + '\\jobb',
  '\\\\wsl$\\Ubuntu\\home\\' + 'kalle',
  'C:\\Users\\' + 'Anna Bergström\\x',
  'C:/Users/' + 'Someone2/x',
];

test('a path of one computer stops in every form, and the finding names the line, not the path', () => {
  for (const p of PATHS) {
    const found = red('docs/x.md', `En rad.\nSe ${p} här.\n`);
    assert.equal(found.length, 1, p);
    assert.ok(found[0].message.includes('rad 2') && !found[0].message.includes(p) && found[0].message.includes('someone'), p);
  }
  assert.equal(red('data/x.json', `{"from": "${'C:' + '\\\\Users\\\\' + 'kalle'}\\\\x.png"}`).length, 1, 'a path in JSON, its backslashes doubled');
  assert.equal(red('src/x.ts', `const a = '${'D:' + '\\\\\\\\' + 'jobb'}';`).length, 1, 'a string in code with four backslashes');
  assert.deepEqual(machinePaths(`a\nb ${PATHS[0]}\nc\n${PATHS[4]} och ${PATHS[7]}`), [2, 4]);
});

test('the made-up names of the tests, Windows\' own folders, a variable and what only looks like a path go through', () => {
  for (const fine of [
    'C:/Users/someone/dev', 'D:/x/y', 'C:/x.png', 'D:/exempel/tmp', 'C:\\Users\\Anna Berg\\Desktop', '/c/Users/x/y', '/Users/someone/y',
    '\\\\wsl$\\Ubuntu\\home\\x', '\\\\?\\c:\\x', '\\\\exempel\\media', 'c:\\\\Users\\\\someone\\\\x',
    'C:/Windows/Fonts/segoeui.ttf', 'C:\\Program Files\\Blender Foundation\\', 'C:/Program Files (x86)/x', 'C:/ProgramData/x',
    '%USERPROFILE%\\AppData\\Local', '$HOME/.config/x', '~/.claude/x', 'C:\\Users\\…', '/c/Users, /d/…',
    'https://example.com/a/b', 'git@github.com:x/y.git', 'kl. 21:40', 'assets/x/y.png', '../a/b', 'scenen\\media\\x', '/studio/karta/',
    '/^(\\d{4})T\\d\\d:\\d\\d$/', 'new RegExp(`const\\\\s+\\\\{[\\\\s\\\\S]*?\\\\}`)', "new RegExp('\\\\bword\\\\b')", 'e?s=i:/höjd/i.test(a)', 'new URL(e,"x:/")',
  ]) assert.deepEqual(red('docs/x.md', `Se ${fine} här.\n`), [], fine);
  assert.deepEqual(red('data/notes.json', '{"text": "Film B:' + '\\nbra, A:' + '\\tx"}'), [], 'in JSON a lone backslash is an escape, not a path');
  assert.deepEqual(red('assets/x.png', 'C:' + '/Users/' + 'kalle'), red('assets/x.png', 'x'), 'media is judged as media only');
});

/** A repo of its own in the temp folder; commit() writes the files (null deletes one) and commits them. */
function tempRepo(t: TestContext) {
  const repo = mkdtempSync(path.join(tmpdir(), 'casino-check-'));
  t.after(() => rmSync(repo, {recursive: true, force: true}));
  const env = {...process.env};
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES']) delete env[key];
  const git = (...args: string[]) => {
    const r = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], {cwd: repo, env, encoding: 'utf8'});
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  const put = (file: string, body: string | Buffer) => { mkdirSync(path.dirname(path.join(repo, file)), {recursive: true}); writeFileSync(path.join(repo, file), body); };
  const commit = (files: Record<string, string | Buffer | null>) => {
    for (const [file, body] of Object.entries(files)) {
      if (body === null) git('rm', '-q', '--', file);
      else { put(file, body); git('add', '-f', '--', file); }
    }
    git('commit', '-q', '--no-verify', '-m', Object.keys(files).join(' '));
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q', '-b', 'main');
  git('config', 'core.autocrlf', 'false');
  return {repo, git, put, commit};
}

test('a push brings the commits the remotes lack: for a new branch only its own, read from Git and not from the working tree', t => {
  const {repo, git, commit} = tempRepo(t);
  const pushed = commit({'.env': 'KEY=x\n'});
  git('update-ref', 'refs/remotes/origin/main', pushed);
  git('switch', '-q', '-c', 'ny');
  const first = commit({'a.ts': 'export const a = 1;\n'}), second = commit({'b.png': 'x'});
  const zero = '0'.repeat(40);

  const pushes = outgoing(repo, `refs/heads/ny ${second} refs/heads/ny ${zero}\nrefs/heads/gammal ${zero} refs/heads/gammal ${pushed}\n`);
  assert.deepEqual(pushes.map(p => p.tip), [second], 'the deleted ref brings nothing');
  assert.deepEqual(new Set(pushes[0].commits), new Set([first, second]), 'nor does the commit on origin/main');
  assert.deepEqual(outgoing(repo, `refs/heads/ny ${second} refs/heads/ny ${first}\n`), [{tip: second, commits: [second]}], 'from a known remote commit');
  assert.deepEqual(outgoing(repo, `refs/heads/ny ${pushed} refs/heads/ny ${second}\n`), [], 'a ref moved back brings nothing');
  assert.deepEqual(outgoing(repo, ''), []);
  assert.throws(() => outgoing(repo, 'refs/heads/ny HEAD refs/heads/ny HEAD\n'), /Oväntad rad/);

  const {files} = changes(repo, pushes[0].commits);
  assert.deepEqual(files.map(f => f.path).sort(), ['a.ts', 'b.png']);
  rmSync(path.join(repo, 'b.png'));
  assert.deepEqual(scan(repo, files).map(f => f.path), ['b.png']);
});

test('the repo\'s own media goes in where the root .gitignore opens a folder for it, and nowhere else', t => {
  const homes = mediaHomes('*.glb\n!/dockan/bygge/modeller/**\n  !/scenen/media/**  \n!/live-bj/video/**\n!/annat/private/**\n!*.mp4\n!/assets/*.png\n!/filmen/**/\n!/**\n');
  assert.deepEqual(homes, ['dockan/bygge/modeller/', 'scenen/media/'], 'only a named folder opened whole, and never where film or pictures of real people lie');
  const at = (name: string, body: string | Buffer) => inspectBlob(name, Buffer.isBuffer(body) ? body : Buffer.from(body), homes);
  assert.deepEqual(at('dockan/bygge/modeller/docka/standarddocka_grund.glb', Buffer.from([1, 0, 2])), [], 'a model in its home: nothing red, and no warning');
  assert.deepEqual(at('scenen/media/rooms/monaco.jpg', 'x'), []);
  assert.deepEqual(at('dockan/bygge/modeller/bord/standardbord_live.glb', Buffer.alloc(6 * 1024 * 1024)), [], 'media in its home may be over 5 MB');
  assert.ok(at('dockan/bygge/modeller/bord/kallor.json', Buffer.alloc(5 * 1024 * 1024 + 1, 'a')).some(f => f.message.includes('5 MB')), 'a text in a home keeps the 5 MB');
  for (const name of ['dockan/inspelningar/a.mp4', 'domen/prov/x/film.mp4', 'modeller/x.glb', 'xdockan/bygge/modeller/x.glb'])
    assert.ok(red(name, 'x').length === 1 && at(name, 'x').length === 1 && at(name, 'x')[0].message.includes('!/<mapp>/**'), name);
  for (const name of ['live-bj/video/a.mp4', 'scenen/media/private/foto.jpg']) assert.ok(at(name, 'x')[0].message.includes('riktiga människor'), name);
  assert.equal(at('scenen/media/.env', '').length, 1, 'an environment file stops in a home too');
  assert.equal(at('scenen/media/rooms/x.jpg', `x ${KEYS[0]}`).filter(f => f.level === 'RED').length, 1, 'and so does a key');

  // In a push: the .gitignore of the pushed commit opens the homes, and a file over 5 MB is judged by name and size.
  const {repo, commit} = tempRepo(t);
  const big = Buffer.alloc(5 * 1024 * 1024 + 1, 1);
  const closed = commit({'.gitignore': '*.glb\n', 'modeller/bord.glb': big, 'modeller/stor.json': big, 'annat/x.glb': 'x'});
  const {files} = changes(repo, [closed]);
  assert.deepEqual(mediaHomesAt(repo, closed), []);
  assert.deepEqual(scan(repo, files, mediaHomesAt(repo, closed)).map(f => f.path).sort(), ['annat/x.glb', 'modeller/bord.glb', 'modeller/bord.glb', 'modeller/stor.json']);
  const open = commit({'.gitignore': '*.glb\n!/modeller/**\n'});
  assert.deepEqual(mediaHomesAt(repo, open), ['modeller/']);
  assert.deepEqual(scan(repo, files, mediaHomesAt(repo, open)).map(f => `${f.path}: ${f.message}`).sort(),
    ['annat/x.glb: Media och binärer går bara in i Git i en mapp som .gitignore i roten öppnar för repots egen media (en rad !/<mapp>/**): det som används och är bra.', 'modeller/stor.json: Filen är större än 5 MB.']);
  assert.deepEqual(mediaHomesAt(repo, '0'.repeat(40)), [], 'a commit that is not there opens nothing');
});

test('the tests follow what they read: the repo\'s for the code and data of every folder and of the root, none for documentation', () => {
  const runs = (...paths: string[]) => testRuns(paths).map(r => r.name);
  for (const file of ['dockan/editor/rorelse.ts', 'dockan/rorelsekatalog.json', 'dockan/rorelser/samling-grund.json', 'standarden/space.ts', 'standarden/matt.ts', 'filmen/efterarbete/lagg-pa-bord.ts', 'filmen/fullmakt.json',
    'studion/server/server.ts', 'studion/sidor/lib/proof-areas.ts', 'scenen/rum.json', 'domen/beslut.json', 'lagret/radera.ts', 'live-bj/verktyg/lyft.py', 'personen/personer/x.json', 'lagret/karta.ts', 'start.ts', 'tsconfig.json', 'package.json', 'package-lock.json', '.ignore', '.gitignore', 'slask/slask.ts'])
    assert.deepEqual(runs(file), ['repot'], file);
  assert.deepEqual(testRuns(['.githooks/pre-push', 'lagret/karta.ts']).map(r => [r.dir, r.command]), [['.', 'node --test .githooks/*.test.ts'], ['.', 'npm test']], 'the root\'s npm test runs every folder\'s tests');
  assert.deepEqual(runs('AGENTS.md', 'standarden/MATT.md', 'domen/DOMAR.md', 'studion/README.md', 'STATUS.md', 'live-bj/README.md', '.claude/skills/doma/SKILL.md'), [], 'documentation only');
  assert.deepEqual(runs('.githooks/check.test.ts', 'README.md'), ['.githooks']);
  assert.deepEqual(runs('.githooks/check.ts'), ['.githooks'], 'no test of the repo reads the check');
  // the slowest test (the doll's whole collection built on a person, dockan/tester/persondocka.test.ts) is passed over when the
  // push touches nothing it reads: the repo's run is told so in its environment, and only then
  const told = (...paths: string[]) => testRuns(paths).find(r => r.name === 'repot')?.env;
  for (const file of ['studion/server/server.ts', 'filmen/klipp.ts', 'lagret/karta.ts', 'scenen/sida.ts', 'domen/beslut.json', 'dockan/editor/rorelse.ts', 'dockan/rorelsekatalog.json', 'personen/ny_dealer.py', 'live-bj/verktyg/lyft.py', 'standarden/tester/platserna.test.ts', 'start.ts'])
    assert.deepEqual(told(file), {[WITHOUT_DOLL_BUILD]: '1'}, file);
  for (const file of ['dockan/kropp/doll.ts', 'dockan/verktyg/lyft-till-docka.ts', 'dockan/verktyg/lyft/fler.ts', 'dockan/rorelser/samling-grund.json', 'dockan/tester/persondocka.test.ts', 'live-bj/data/lyft/fler/x.json', 'standarden/space.ts',
    'standarden/table-live.ts', 'personen/personer/x.json', 'package.json', 'package-lock.json', 'tsconfig.json'])
    assert.equal(told(file), undefined, file);
  assert.equal(told('studion/server/server.ts', 'dockan/kropp/doll.ts'), undefined, 'one path of the doll\'s build among others is enough');
  assert.equal(told('.githooks/check.ts', 'lagret/karta.ts'), undefined, 'a push that changes the check runs every test');
  assert.deepEqual(runs('.gitattributes'), ['.githooks', 'repot'], 'how every file is checked out');
  assert.deepEqual(runs('.cursorignore', 'STARTA studion.cmd'), [], 'what no test reads');
});

test('the root\'s npm test names test files that exist, and the measures\' tool and printout lie where the check looks', () => {
  const root = fileURLToPath(new URL('../', import.meta.url)), script = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).scripts.test as string;
  for (const glob of script.match(/[\w./-]+\/\*\.test\.ts/g) ?? []) assert.ok(readdirSync(path.join(root, path.dirname(glob))).some(f => f.endsWith('.test.ts')), `${glob} finds tests`);
  for (const folder of ['dockan', 'standarden', 'filmen', 'scenen', 'domen', 'lagret', 'studion']) assert.ok(script.includes(`${folder}/tester/*.test.ts`), `${folder}: its tests are in the root's npm test`);
  for (const file of [MATT.tool, MATT.printout]) assert.ok(existsSync(path.join(root, file)), file);
});

test('a deletion and a rename choose the tests as well, and only a file that is there is read', t => {
  const {repo, commit} = tempRepo(t);
  commit({'dockan/editor/rorelse.ts': 'export const a = 1;\n', 'live-bj/verktyg/lyft.py': 'x = 1\n'});
  const deletion = changes(repo, [commit({'dockan/editor/rorelse.ts': null})]);
  assert.deepEqual(deletion, {paths: ['dockan/editor/rorelse.ts'], files: []});
  assert.deepEqual(testRuns(deletion.paths).map(r => r.name), ['repot'], 'a commit that only deletes can break an import');
  const rename = changes(repo, [commit({'live-bj/verktyg/lyft.py': null, 'live-bj/verktyg/lyft2.py': 'x = 1\n'})]);
  assert.deepEqual(rename.paths.sort(), ['live-bj/verktyg/lyft.py', 'live-bj/verktyg/lyft2.py']);
  assert.deepEqual(rename.files.map(f => f.path), ['live-bj/verktyg/lyft2.py']);
  assert.deepEqual(scan(repo, rename.files), []);
});

// The probe of a test run: red when it sees what is not pushed, or misses a dependency or what is.
const PROBE = `import {existsSync, readFileSync} from 'node:fs';
process.exit(existsSync('ny.ts') || readFileSync('x.ts', 'utf8') !== 'export const x = 2;\\n' || !existsSync('../node_modules/dep/index.js') || !existsSync('sidor/node_modules/dep/index.js') ? 1 : 0);
`;

test('the tests run on what is pushed, always in a clean copy that borrows the dependencies by a link and goes after', t => {
  const {repo, git, put, commit} = tempRepo(t);
  const old = commit({'.gitignore': 'node_modules/\n.venv/\n', 'live-bj/python/requirements.txt': 'mediapipe\n', 'studion/x.ts': 'export const x = 1;\n', 'studion/sidor/y.ts': 'export const y = 1;\n', 'studion/probe.mjs': PROBE});
  for (const dependency of DEPENDENCIES) put(`${dependency}/dep/index.js`, 'export default 1;\n');
  const tip = commit({'studion/x.ts': 'export const x = 2;\n'});
  const probe = [{name: 'prov', dir: 'studion', command: 'node probe.mjs'}], said: string[] = [], say = (line: string) => said.push(line);
  const worktrees = () => git('worktree', 'list', '--porcelain').split('\n').filter(l => l.startsWith('worktree ')).length;

  assert.equal(differs(repo, tip), '', 'a clean tree; what Git ignores does not count');
  assert.equal(checkAt(repo, tip, probe, say), true);
  assert.deepEqual(said, [`Commiten ${tip.slice(0, 7)} kontrolleras i en ren kopia i en tillfällig mapp: bara det som pushas prövas.`, 'Testerna i prov: node probe.mjs'], 'a clean tree too');
  assert.equal(differs(repo, old), `Här är en annan commit än ${old.slice(0, 7)} utcheckad.`);

  put('studion/x.ts', 'export const x = 3;\n');
  put('studion/ny.ts', 'export const n = 1;\n');
  rmSync(path.join(repo, 'studion/sidor/y.ts'));
  assert.equal(differs(repo, tip), 'Arbetsträdet har ändringar som inte följer med pushen och inte prövas: 1 ändrad fil, 1 borttagen fil och 1 ny fil (studion/x.ts, studion/sidor/y.ts, studion/ny.ts).');
  git('add', 'studion/ny.ts');
  assert.match(differs(repo, tip), /1 ny fil/, 'a file in the index only is new as well');

  let copy = '';
  assert.equal(inCleanCopy(repo, tip, dir => {
    copy = dir;
    assert.equal(readFileSync(path.join(dir, 'studion/x.ts'), 'utf8'), 'export const x = 2;\n', 'the commit, not the working tree');
    assert.ok(!existsSync(path.join(dir, 'studion/ny.ts')) && existsSync(path.join(dir, 'studion/sidor/y.ts')));
    for (const dependency of DEPENDENCIES) {
      assert.ok(lstatSync(path.join(dir, dependency)).isSymbolicLink(), dependency);
      assert.equal(realpathSync(path.join(dir, dependency)), realpathSync(path.join(repo, dependency)));
    }
    return 'klart';
  }, say), 'klart');
  const gone = () => {
    assert.ok(!existsSync(copy), 'the copy is gone');
    for (const dependency of DEPENDENCIES) assert.ok(existsSync(path.join(repo, dependency, 'dep/index.js')), 'what a link pointed at stays');
    assert.equal(worktrees(), 1);
  };
  gone();
  assert.throws(() => inCleanCopy(repo, tip, dir => { copy = dir; throw Error('rött i testerna'); }, say), /rött i testerna/);
  gone();

  said.length = 0;
  assert.equal(checkAt(repo, tip, probe, say), true, 'the probe sees neither the changed nor the new file');
  assert.match(said[0], /^Commiten \w{7} kontrolleras i en ren kopia i en tillfällig mapp: bara det som pushas prövas\. Arbetsträdet har ändringar .+\)\.$/);
  assert.equal(checkAt(repo, old, probe, () => {}), false, 'an older commit is tested as it is, and its x.ts is red');
  assert.equal(worktrees(), 1);

  // A file the commit takes out of Git but that lies on, ignored: the tree looks clean, and the commit is red all the same.
  git('reset', '-q'); rmSync(path.join(repo, 'studion/ny.ts')); git('checkout', '--', '.');
  git('rm', '-q', '--cached', 'studion/x.ts');
  const untracked = commit({'.gitignore': 'node_modules/\n.venv/\nstudion/x.ts\n'});
  assert.equal(differs(repo, untracked), '');
  assert.ok(existsSync(path.join(repo, 'studion/x.ts')));
  assert.equal(checkAt(repo, untracked, probe, () => {}), false, 'the copy has no x.ts');
  assert.equal(worktrees(), 1);
});

test('the clean-up finds what earlier runs left and removes it, the links first, and leaves a copy whose link will not go', t => {
  const {repo, git, put, commit} = tempRepo(t);
  const tip = commit({'.gitignore': 'node_modules/\n.venv/\n', 'live-bj/python/requirements.txt': 'mediapipe\n', 'studion/sidor/y.ts': 'export const y = 1;\n'});
  for (const dependency of DEPENDENCIES) put(`${dependency}/dep/index.js`, 'export default 1;\n');
  // A temp folder of its own, named through a link as a short 8.3 name or a linked folder names it, so that the test
  // meets neither the copies of real runs nor the spelling Git keeps.
  const real = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'casino-temp-'))), spelled = `${real}-lank`, kind = process.platform === 'win32' ? 'junction' : 'dir';
  symlinkSync(real, spelled, kind);
  const saved = Object.fromEntries(['TEMP', 'TMP', 'TMPDIR'].map(key => [key, process.env[key]]));
  for (const key of Object.keys(saved)) process.env[key] = spelled;
  t.after(() => {
    for (const [key, value] of Object.entries(saved)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
    unlinkSync(spelled);
    rmSync(real, {recursive: true, force: true});
  });
  const admin = (dir: string) => readFileSync(path.join(dir, '.git'), 'utf8').replace(/^gitdir:\s*/, '').trim();
  const made = (name: string, old = true) => {
    const dir = path.join(real, `casino-kontrollen-${name}`);
    git('worktree', 'add', '--quiet', '--detach', dir, tip);
    for (const dependency of DEPENDENCIES) symlinkSync(realpathSync(path.join(repo, dependency)), path.join(dir, dependency), kind);
    const then = Date.now() / 1000 - 3 * 60 * 60;
    if (old) utimesSync(path.join(dir, '.git'), then, then);
    return dir;
  };
  const listed = () => git('worktree', 'list', '--porcelain').split('\n').filter(l => l.startsWith('worktree ')).map(l => path.basename(l));
  const kept = () => { for (const dependency of DEPENDENCIES) assert.ok(existsSync(path.join(repo, dependency, 'dep/index.js')), 'what a link pointed at stays'); };

  // A link that will not go: the copy is left, said, and goes the next time.
  const stuck = made('fast', false), said: string[] = [];
  assert.equal(removeCopy(repo, stuck, line => said.push(line), () => { throw Error('upptagen'); }), false);
  assert.ok(lstatSync(path.join(stuck, DEPENDENCIES[0])).isSymbolicLink() && existsSync(path.join(stuck, 'studion/sidor/y.ts')), 'the copy and its link are left');
  assert.match(said[0], /^\[VARNING\] Den tillfälliga kopian .+ är kvar: länken .+ gick inte att ta bort\. Kontrollen försöker igen nästa gång/);
  kept();
  assert.equal(removeCopy(repo, stuck, () => {}), true);
  assert.ok(!existsSync(stuck) && !listed().includes('casino-kontrollen-fast'));
  kept();

  // Only the check's own copies, by name, and none that somebody locked.
  const other = path.join(real, 'annan');
  git('worktree', 'add', '--quiet', '--detach', other, tip);
  said.length = 0;
  assert.equal(removeCopy(repo, other, line => said.push(line)), false);
  assert.ok(existsSync(other) && listed().includes('annan') && said[0].includes('ingen av kontrollens kopior'));
  const locked = made('last');
  git('worktree', 'lock', '--reason', 'min', locked);
  said.length = 0;
  assert.equal(removeCopy(repo, locked, line => said.push(line)), false);
  assert.ok(existsSync(locked) && said[0].includes('är låst (min)'));

  // Left by earlier runs: a killed run's copy, one Git has let go of, a killed git worktree add (locked as initializing,
  // its folder gone), and a new one that another run is still at work in.
  const killed = made('dod'), loose = made('los'), busy = made('pagar', false);
  rmSync(admin(loose), {recursive: true, force: true});
  const half = path.join(real, 'casino-kontrollen-halv');
  git('worktree', 'add', '--quiet', '--detach', half, tip);
  writeFileSync(path.join(admin(half), 'locked'), 'initializing\n');
  rmSync(half, {recursive: true, force: true});
  assert.ok(listed().includes('casino-kontrollen-halv') && !listed().includes('casino-kontrollen-los'));

  assert.equal(inCleanCopy(repo, tip, dir => path.dirname(dir) === real, () => {}), true, 'the copy is made in the temp folder as it is named');
  assert.ok(!existsSync(killed) && !existsSync(loose), 'the old copies are gone');
  assert.deepEqual(listed().filter(name => name.startsWith('casino-kontrollen-')).sort(), ['casino-kontrollen-last', 'casino-kontrollen-pagar'], 'and Git has let go of them, the one locked as initializing too');
  assert.ok(existsSync(busy) && existsSync(locked) && existsSync(other), 'the new one, the locked one and the other are left alone');
  kept();
  git('worktree', 'unlock', locked);
  assert.equal(removeCopy(repo, locked, () => {}), true);
  assert.equal(removeCopy(repo, busy, () => {}), true);
  git('worktree', 'remove', '--force', other);
  assert.deepEqual(readdirSync(real), []);
});

// A matt.ts of its own: --kolla is green when the printout says "ratt"; without --kolla it writes it, which the check
// must never do. (matt.ts is run from the copy's root, as the check runs the real one.)
const MATT_TOOL = `import {readFileSync, writeFileSync} from 'node:fs';
if (!process.argv.includes('--kolla')) writeFileSync('standarden/MATT.md', 'skriven\\n');
else if (readFileSync('standarden/MATT.md', 'utf8') !== 'ratt\\n') { console.log('MATT.md stämmer inte med källorna.'); process.exit(1); }
`;

test('MATT.md is checked as the pushed commit has it, in the clean copy, and the shared tree is never written', t => {
  const {repo, put, commit} = tempRepo(t);
  const read = (file: string) => readFileSync(path.join(repo, file), 'utf8');
  const said: string[] = [], say = (line: string) => said.push(line);
  const lone = commit({'standarden/MATT.md': 'ratt\n'});
  assert.equal(checkAt(repo, lone, [], say), false, 'a printout without the tool that writes it is red, not skipped');
  assert.match(said.at(-1)!, /^Rött: commiten \w{7} har standarden\/MATT\.md men inte standarden\/matt\.ts som skriver den/);
  const stale = commit({'standarden/matt.ts': MATT_TOOL, 'standarden/MATT.md': 'fel\n'});
  put('standarden/MATT.md', 'ratt\n');
  assert.equal(checkAt(repo, stale, [], say), false, 'the commit is stale, though the working tree is right');
  assert.equal(read('standarden/MATT.md'), 'ratt\n', 'not written over');
  assert.ok(said.includes('MATT.md stämmer inte med källorna.'), 'what matt.ts said');
  assert.equal(said.at(-1), `Rött: standarden/MATT.md i commiten ${stale.slice(0, 7)} stämmer inte med måtten i koden. Kör node standarden/matt.ts, committa standarden/MATT.md och pusha igen.`);
  const right = commit({'standarden/MATT.md': 'ratt\n'});
  put('standarden/MATT.md', 'fel\n');
  assert.equal(checkAt(repo, right, [], () => {}), true, 'the commit is right, though the working tree is stale');
  assert.equal(read('standarden/MATT.md'), 'fel\n');
});

test('MATT.md stays LF in every checkout, also where Git writes CRLF (core.autocrlf=true)', t => {
  const {repo, git, commit} = tempRepo(t);
  git('config', 'core.autocrlf', 'true');
  const bare = commit({'standarden/matt.ts': MATT_TOOL, 'standarden/MATT.md': 'ratt\n'});
  assert.equal(checkAt(repo, bare, [], () => {}), false, 'without the attributes the copy has MATT.md with CRLF, and no command makes it right');
  const pinned = commit({'.gitattributes': readFileSync(new URL('../.gitattributes', import.meta.url), 'utf8')});
  assert.equal(git('check-attr', 'eol', '--', 'standarden/MATT.md'), 'standarden/MATT.md: eol: lf');
  assert.equal(checkAt(repo, pinned, [], () => {}), true, 'the root .gitattributes keeps it LF');
});

test('a large text that the root .ignore does not hide stops; the .ignore decides as Git reads it, negations too', t => {
  const big = Buffer.alloc(300 * 1024 + 1, 'a');
  assert.equal(heaviness('data/a.json', big), '301 kB');
  assert.equal(heaviness('data/a.json', Buffer.from('[' + '1,'.repeat(10_001) + '1]\n')), 'en rad på 20005 tecken');
  assert.equal(heaviness('data/a.json', Buffer.from(('x'.repeat(20_000) + '\r\n').repeat(10))), '', 'a line of 20 000 characters is fine');
  assert.equal(heaviness('a/x.png', big), '', 'media is judged as media');
  assert.equal(heaviness('a/x.dat', Buffer.alloc(400 * 1024)), '', 'binary content is no text');
  assert.equal(heaviness('a/x.dat', Buffer.concat([Buffer.from([0xff, 0xfe, 0, 0, 1, 2]), Buffer.alloc(400 * 1024, 1)])), '', 'nor behind a byte-order mark');
  // UTF-16 with its byte-order mark is text to ripgrep, though half its bytes are zero.
  const utf16 = (text: string, big = false) => big ? Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from(text, 'utf16le').swap16()]) : Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]);
  assert.equal(heaviness('data/a.txt', utf16('a'.repeat(160 * 1024))), '321 kB');
  assert.equal(heaviness('data/a.txt', utf16('x'.repeat(20_001) + '\r\nkort\r\n')), 'en rad på 20001 tecken');
  assert.equal(heaviness('data/a.txt', utf16('x'.repeat(20_001) + '\n', true)), 'en rad på 20001 tecken', 'big-endian too');
  assert.equal(heaviness('data/a.txt', utf16('x'.repeat(5_000) + '\n'.repeat(5))), '');
  assert.deepEqual(red('data/a.txt', utf16(`token = "${'t'.repeat(30)}"\n`)).map(f => f.message.slice(0, 22)), ['Ser ut som en hemlighe'], 'a key in UTF-16 is seen');
  assert.deepEqual(red('data/a.txt', utf16(`Se ${PATHS[0]}\n`)).length, 1, 'a machine path in UTF-16 is seen');
  // The mark may stand before UTF-8 or binary bytes: the UTF-8 reading still counts, the UTF-16 one only adds.
  const mark = (bytes: number[], body: string) => Buffer.concat([Buffer.from(bytes), Buffer.from(body)]);
  for (const [bytes, body, what] of [[[0xff, 0xfe], `export const k = '${KEYS[0]}';\n`, 'FF FE and a key'], [[0xff, 0xfe], `Se ${PATHS[0]} här.\n`, 'FF FE and a machine path'],
    [[0xfe, 0xff], `export const k = '${KEYS[0]}';\n`, 'FE FF and a key'], [[0xff, 0xfe, 0, 0, 1, 2], `export const k = '${KEYS[0]}';\n`, 'FF FE 00 00 01 02 and a key']] as const) {
    assert.equal(red('data/notes.txt', mark([...bytes], body)).length, 1, what);
  }

  const ignore = '# Machine data\n/data/**\n!/data/**/\n!/data/**/*.md\n/live/spar/\n*.big\n';
  const paths = ['data/a/b.json', 'data/a/README.md', 'live/spar/x.json', 'live/stil.json', 'x/y.big', 'src/a.ts'];
  assert.deepEqual([...hiddenBy(ignore, paths)].sort(), ['data/a/b.json', 'live/spar/x.json', 'x/y.big']);
  // Case counts as ripgrep counts it, on Windows too: a pattern in lower case hides only what is written so.
  assert.deepEqual([...hiddenBy('/live/rorelse.json\n/data/\n', ['live/Rorelse.json', 'live/rorelse.json', 'data/x.JSON', 'Data/x.json'])].sort(),
    ['data/x.JSON', 'live/rorelse.json'], 'Rorelse.json and Data/ are seen, data/x.JSON is hidden by its folder');
  const found = heavyFiles(ignore, paths.map(p => ({path: p, bytes: big})));
  assert.deepEqual(found.map(f => [f.level, f.path]), [['RED', 'data/a/README.md'], ['RED', 'live/stil.json'], ['RED', 'src/a.ts']]);
  assert.ok(found[0].message.includes('Lägg in filen i .ignore i roten med en rad om vad den är, eller gör den mindre.'));

  // In a push: the file as the pushed commit has it, against the .ignore of that commit; a deleted file is not read. Every
  // commit is made first, so that the working tree is none of the first three.
  const {repo, commit} = tempRepo(t);
  const line = Buffer.from('[' + '1,'.repeat(15_000) + '1]\n');
  const first = commit({'.ignore': '/live/spar/\n', 'live/spar/x.json': big, 'live/stil.json': big, 'live/rad.json': line, 'live/liten.json': '{}\n'});
  const second = commit({'.ignore': '/live/spar/\n# The style, one long line\n/live/stil.json\n'});
  const third = commit({'live/stil.json': null, 'live/ny.json': big});
  const shown = commit({'.ignore': '# Nothing hidden\n'});
  assert.deepEqual(heavyAt(repo, first, ['live/spar/x.json', 'live/stil.json', 'live/liten.json']).map(f => f.path), ['live/stil.json']);
  assert.deepEqual(heavyAt(repo, first, ['live/rad.json']).map(f => f.path), ['live/rad.json'], 'a long line under 300 kB');
  assert.deepEqual(heavyAt(repo, first, ['live/liten.json']), [], 'only the touched files are weighed');
  assert.deepEqual(heavyAt(repo, second, ['live/stil.json', '.ignore']).map(f => f.path), ['live/rad.json'], 'hidden in the same push; a changed .ignore weighs the rest');
  assert.deepEqual(heavyAt(repo, third, ['live/stil.json', 'live/ny.json']).map(f => f.path), ['live/ny.json']);
  // A push that only changes .ignore weighs every file of the commit: what it brings back into search is red.
  assert.deepEqual(heavyAt(repo, shown, ['.ignore']).map(f => f.path), ['live/ny.json', 'live/rad.json', 'live/spar/x.json']);
});

test('the documents every agent adds to keep themselves short: a longer STATUS.md or AGENTS.md is refused', () => {
  const lines = (n: number) => Array.from({length: n}, (_, i) => `rad ${i + 1}`).join('\n') + '\n';
  const long = (name: string, body: string) => tooLong(name, Buffer.from(body));
  assert.deepEqual(long('STATUS.md', lines(LONGEST['STATUS.md'])), [], 'at the limit');
  assert.match(long('STATUS.md', lines(LONGEST['STATUS.md'] + 1))[0].message, /har 121 rader/);
  assert.match(long('AGENTS.md', lines(LONGEST['AGENTS.md'] + 5))[0].message, /högst 150 rader/);
  assert.equal(long('STATUS.md', 'x'.repeat(LONGEST['STATUS.md'] * 130 + 1) + '\n').length, 1, 'long lines are no way round it');
  assert.deepEqual(long('dockan/README.md', lines(900)), [], 'another document is not held');
  assert.deepEqual(red('STATUS.md', lines(900)), [], 'the length is not a fault of a blob in an outgoing commit: only of the version that is published');
  assert.deepEqual(tooLongAt(process.cwd(), 'HEAD', ['dockan/README.md']), [], 'a push that does not touch the documents is not asked');
  assert.deepEqual(long('dockan/STATUS.md', lines(900)), [], 'only the root\'s own');
});

test('the heavy doll test runs once for each content of what it reads: its imports step by step and its data, never twice for the same', t => {
  // The imports: ./ and ../ to .ts files, resolved from the importing file; packages and node: are not the repo's.
  assert.deepEqual(importsOf('dockan/tester/a.test.ts', "import {x} from '../kropp/doll.ts';\nimport type {V} from '../../standarden/space.ts';\nimport test from 'node:test';\nimport * as T from 'three';\nexport {y} from './b.ts';\nconst m = await import('../verktyg/c.ts');"),
    ['dockan/kropp/doll.ts', 'standarden/space.ts', 'dockan/tester/b.ts', 'dockan/verktyg/c.ts']);
  const files: Record<string, string> = {
    [DOLL_TEST]: "import {d} from '../kropp/doll.ts';\nimport {k} from '../verktyg/lyft-till-docka.ts';",
    'dockan/kropp/doll.ts': "import {L} from '../../standarden/table-live.ts';",
    'dockan/verktyg/lyft-till-docka.ts': "import {S} from '../../standarden/space.ts';",
    'standarden/table-live.ts': "import {S} from './space.ts';", 'standarden/space.ts': '', 'standarden/standard.ts': "import {S} from './space.ts';",
    'dockan/rorelser/samling-grund.json': '{}', 'live-bj/data/lyft/a.json': '{}', 'personen/personer/a.json': '{}', 'dockan/kropp/persondockor.ts': '',
    'dockan/bygge/modeller/docka/standarddocka_grund.glb': '',
    'package.json': '{}', 'package-lock.json': '{}', 'scenen/film.ts': '', '.githooks/check.ts': '',
  };
  const blobs = (changed: Record<string, string> = {}) => new Map(Object.keys(files).map(p => [p, changed[p] ?? `blob-${p}`]));
  const fp = (changed?: Record<string, string>, node = 'v24') => dollFingerprint(blobs(changed), file => files[file], node);
  const base = fp();
  assert.match(base ?? '', /^[0-9a-f]{64}$/);
  // What it reads changes it: a module in the chain of imports, its data, the lock, Node.
  for (const p of ['dockan/kropp/doll.ts', 'standarden/space.ts', 'standarden/table-live.ts', 'dockan/rorelser/samling-grund.json', 'live-bj/data/lyft/a.json', 'personen/personer/a.json', 'dockan/kropp/persondockor.ts', 'dockan/bygge/modeller/docka/standarddocka_grund.glb', 'package-lock.json', DOLL_TEST])
    assert.notEqual(fp({[p]: 'other'}), base, p);
  assert.notEqual(fp(undefined, 'v25'), base, 'another Node');
  // What it does not read leaves it: the light in standard.ts, the scene, the test list in package.json, the check itself.
  for (const p of ['standarden/standard.ts', 'scenen/film.ts', 'package.json', '.githooks/check.ts']) assert.equal(fp({[p]: 'other'}), base, p);
  assert.equal(dollFingerprint(new Map([['scenen/film.ts', 'b']]), () => ''), null, 'no test, nothing to remember');
  // Remembered when green; a push with the same fingerprint skips the test with a word, one with another runs it.
  const dir = mkdtempSync(path.join(tmpdir(), 'tunga-testet-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const memo = path.join(dir, 'kontrollen', 'tunga-testet.json');
  assert.equal(greenBefore(memo, base!), null, 'no file: nothing remembered');
  const runsFor = () => testRuns(['dockan/kropp/doll.ts', 'scenen/film.ts']);
  assert.equal(skipWhenGreen(runsFor(), base, null), base, 'not gone through before: it runs, and its fingerprint is to be remembered');
  rememberGreen(memo, base!, 'abcdef1234567890', new Date('2026-12-03T05:00:00Z'));
  const runs = runsFor(), before = greenBefore(memo, base!);
  assert.equal(before?.commit, 'abcdef1234567890');
  assert.equal(skipWhenGreen(runs, base, before), null, 'gone through: nothing more to remember');
  const repo = runs.find(r => r.name === 'repot')!;
  assert.deepEqual(repo.env, {[WITHOUT_DOLL_BUILD]: '1'});
  assert.match(repo.why ?? '', /detsamma som när den gick igenom \(abcdef1, 2026-12-03 05:00\)/);
  assert.equal(greenBefore(memo, fp({'standarden/space.ts': 'other'})!), null, 'another content is not remembered');
  rememberGreen(memo, 'x'.repeat(64), 'b'.repeat(40));
  assert.deepEqual(JSON.parse(readFileSync(memo, 'utf8')).grona.map((g: {commit: string}) => g.commit.slice(0, 1)), ['b', 'a'], 'newest first');
  // A push that does not touch the build skips it as before, and nothing is remembered.
  assert.equal(skipWhenGreen(testRuns(['scenen/film.ts']), base, null), null);
});
