// Skyddar: programmen personens verktyg startar (personen/ny_dealer.py och personen/matt-ur-bilder/matt_ur_bilder.py: node,
// ffmpeg, ffprobe, Blender, SAM). Varje barn startas med stängd indata och utan eget fönster (BARN, personen/skydd.py
// utan_fonster): ett verktyg som körs utan konsol (lösgjort, som Nodes spawn med detached) gav annars varje konsolprogram
// ett eget synligt fönster på Jakobs skärm, och ffmpeg läser tangenter ur den indata det ärver. Och en ruta ur dockfilmen som
// ffmpeg inte gav (en ruta efter filmens slut: ffmpeg slutar då utan fel och skriver ingenting) stoppar steget i stället för
// att stå som en bild i rutornas lista. Utan Python, eller utan ffmpeg för rutan, hoppas testerna över och säger det.
//   node --test personen/tester/underprocesser.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasPython = spawnSync(PYTHON, ['-c', 'import sys; sys.exit(sys.version_info < (3, 12))'], {stdio: 'ignore', timeout: 60000}).status === 0;
const hasFfmpeg = !spawnSync('ffmpeg', ['-version'], {stdio: 'ignore', timeout: 60000}).error;
const skip = !hasPython && 'Python 3.12 saknas';

/** A repo in a temporary folder with the command and Vera Holm, enough for its own functions to be loaded (--lage). */
function sandbox() {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-underprocesser-'));
  const put = (rel: string, data = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), data); };
  for (const f of ['personen/ny_dealer.py', 'personen/skydd.py', 'personen/matt-ur-bilder/personmatt.py', 'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json']) {
    mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f));
  }
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) put(`personen/bilder/vera-holm/${f}`);
  put('personen/personer/vera-holm.json', JSON.stringify({person: 'vera-holm', docka: {namn: 'vera', grund: 'grund', passa: {}}}));
  return {root, put, done: () => rmSync(root, {recursive: true, force: true})};
}
/** Python that loads the command's own functions without any step being run, and then runs `then`. */
const loaded = (then: string) => `import contextlib, io, json, runpy, sys
sys.argv = ['personen/ny_dealer.py', 'vera-holm', '--lage']
with contextlib.redirect_stdout(io.StringIO()):
    g = runpy.run_path('personen/ny_dealer.py')
${then}`;

test('a program the command starts while it has no console of its own opens no window', {skip: (process.platform !== 'win32' && 'bara Windows har konsolfönster') || skip}, async () => {
  const t = sandbox();
  try {
    // (the child says whether it has a console window that shows, and whether its input is closed)
    t.put('barn.py', ['import ctypes, json, sys', 'k = ctypes.windll.kernel32', 'k.GetConsoleWindow.restype = ctypes.c_void_p', 'w = k.GetConsoleWindow()',
      "print(json.dumps({'syns': bool(w) and bool(ctypes.windll.user32.IsWindowVisible(ctypes.c_void_p(w))), 'indata': sys.stdin.read() if sys.stdin else None}))"].join('\n'));
    t.put('fraga.py', loaded(["import ctypes", "konsol = ctypes.windll.kernel32.GetConsoleProcessList((ctypes.c_uint32 * 1)(), 1) > 0",
      "r = g['kor']([sys.executable, '-I', 'barn.py'], fanga=True)", "print(json.dumps({'konsol': konsol, **json.loads(r.stdout.strip().splitlines()[-1])}))"].join('\n')));
    // The command started without a console, as Node's spawn with detached starts it (DETACHED_PROCESS). The Python itself,
    // not the venv's python.exe: that is a launcher which starts the real one, and a launcher without a console gives the
    // real one a console window of its own before the command has begun.
    const base = spawnSync(PYTHON, ['-I', '-c', 'import sys; print(sys._base_executable)'], {encoding: 'utf8', timeout: 60000}).stdout.trim();
    const c = spawn(base, ['-X', 'utf8', '-I', 'fraga.py'], {cwd: t.root, detached: true, stdio: ['ignore', 'pipe', 'pipe']});
    let out = '', err = ''; c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { err += d; });
    const status = await new Promise<number | null>(done => c.on('close', done));
    assert.equal(status, 0, err);
    const said = JSON.parse(out.trim().split('\n').at(-1)!) as {konsol: boolean; syns: boolean; indata: string | null};
    assert.equal(said.konsol, false, 'the command ran without a console');
    assert.equal(said.syns, false, 'no window showed for the child');
    assert.equal(said.indata, '', 'the child\'s input is closed');
  } finally { t.done(); }
});

test('every program the person\'s tools start gets BARN: closed input and no window of its own', {skip}, () => {
  // (read from the code itself: each subprocess.run or Popen in personen/ passes **BARN)
  const kod = ['import ast, json, sys', 'from pathlib import Path', 'ut = []',
    "for fil in sorted(Path('personen').rglob('*.py')):",
    "    for n in ast.walk(ast.parse(fil.read_text(encoding='utf-8'))):",
    "        if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and isinstance(n.func.value, ast.Name) and n.func.value.id == 'subprocess' and n.func.attr in ('run', 'Popen', 'call', 'check_call', 'check_output'):",
    "            ut.append({'var': f'{fil.as_posix()}:{n.lineno}', 'barn': any(k.arg is None and isinstance(k.value, ast.Name) and k.value.id == 'BARN' for k in n.keywords)})",
    'print(json.dumps(ut))'].join('\n');
  const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', '-c', kod], {cwd: CASINO, encoding: 'utf8', timeout: 60000});
  assert.equal(r.status, 0, r.stderr);
  const calls = JSON.parse(r.stdout) as {var: string; barn: boolean}[];
  assert.ok(calls.length >= 10, `the calls were found (${calls.length})`);
  assert.deepEqual(calls.filter(c => !c.barn).map(c => c.var), [], 'every call passes **BARN');
});

test('a frame of the doll\'s film that ffmpeg did not give stops the step: it never stands as a picture in the list', {skip: skip || (!hasFfmpeg && 'ffmpeg saknas')}, () => {
  const t = sandbox();
  try {
    const film = path.join(t.root, 'kort.mp4');
    const made = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=64x36:rate=30', '-frames:v', '10', '-pix_fmt', 'yuv420p', film], {stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000});
    assert.equal(made.status, 0, String(made.stderr));
    t.put('fraga.py', loaded([
      "g['UT'].mkdir(parents=True, exist_ok=True)",
      "print(json.dumps({'ruta': g['ta_ruta'](g['Path']('kort.mp4'), 4).name}))",
      'try:', "    g['ta_ruta'](g['Path']('kort.mp4'), 50)", "    print(json.dumps({'efter': 'gick'}))",
      'except SystemExit as e:', "    print(json.dumps({'efter': str(e)}, ensure_ascii=False))"].join('\n')));
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'fraga.py'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.equal(r.status, 0, r.stderr);
    const [inne, efter] = r.stdout.trim().split('\n').filter(x => x.startsWith('{')).map(x => JSON.parse(x)) as [{ruta: string}, {efter: string}];
    assert.equal(inne.ruta, 'docka-ruta-04.png');
    assert.ok(existsSync(path.join(t.root, 'personen/korningar/vera-holm/dockfilm/docka-ruta-04.png')), 'a frame inside the film is taken');
    assert.match(efter.efter, /ruta 50 finns inte i dockfilmen kort\.mp4 \(10 rutor\)/);
    assert.equal(existsSync(path.join(t.root, 'personen/korningar/vera-holm/dockfilm/docka-ruta-50.png')), false);
  } finally { t.done(); }
});
