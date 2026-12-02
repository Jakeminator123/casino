// Skyddar: det som väntar på honom och hans val – städningen tar bara slask som är klart eller glömt (inte ändrat på tre dygn), aldrig granska/ och aldrig något utanför.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, utimesSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {klar, stada, stadaAll, type Options} from '../../slask/slask.ts';

// The clock is moved a month forward rather than the files back: a file's change time (ctime) cannot be set.
const DAY = 864e5, LATER = Date.now() + 30 * DAY;

test('studions städkommando använder den valda slaskmappen', () => {
  const slask = mkdtempSync(path.join(tmpdir(), 'studion-vald-slask-'));
  try {
    const svar = execFileSync(process.execPath, ['slask/slask.ts', 'stada', '--studion', '--torr'], {
      encoding: 'utf8', env: {...process.env, DEALER_SLASK: slask},
    });
    assert.ok(svar.includes(`i ${slask} som`), svar);
  } finally { rmSync(slask, {recursive: true, force: true}); }
});

function world() {
  const base = mkdtempSync(path.join(tmpdir(), 'dealer-stada-')), slask = path.join(base, 'slask', 'studion'), repo = path.join(base, 'studion');
  mkdirSync(slask, {recursive: true}); mkdirSync(repo);
  const put = (rel: string) => { const f = path.join(slask, rel); mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, 'x'); return f; };
  const go = (argv: string[], o: Options = {}) => {
    const lines: string[] = [], code = stada(argv, {slask, repo, now: LATER, out: l => lines.push(l), err: l => lines.push(l), ...o});
    return {code, text: lines.join('\n')};
  };
  return {base, slask, repo, put, go, done: () => rmSync(base, {recursive: true, force: true})};
}

test('finished work goes when its doer says so: its own folder only, never granska/ or a path out of the slask', () => {
  const base = mkdtempSync(path.join(tmpdir(), 'casino-klar-')), root = path.join(base, 'slask');
  const put = (rel: string) => { const f = path.join(root, rel); mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, 'x'); return f; };
  try {
    put('dockan/vilan/bild.png'); put('dockan/annat/kvar.png'); put('dockan/granska/väntar/film.mp4'); writeFileSync(path.join(base, 'utanför.txt'), 'v');
    const lines: string[] = [], go = (arg?: string) => klar(arg, {root, out: l => lines.push(l), err: l => lines.push(l)});
    assert.equal(go('dockan/vilan'), 0, lines.join('\n'));
    assert.deepEqual(readdirSync(path.join(root, 'dockan')).sort(), ['annat', 'granska']);
    assert.equal(go('dockan/vilan'), 0, 'already gone is nothing to remove');
    for (const bad of [undefined, 'dockan', 'dockan/granska', '../utanför.txt', 'dockan/../..', 'dockan/a/b']) assert.equal(go(bad), 1, String(bad));
    assert.ok(existsSync(path.join(root, 'dockan/granska/väntar/film.mp4')) && existsSync(path.join(base, 'utanför.txt')));
  } finally { rmSync(base, {recursive: true, force: true}); }
});

test('klar never goes through a linked project folder, refuses GRANSKA as granska, and takes a Swedish name', t => {
  const base = mkdtempSync(path.join(tmpdir(), 'casino-klar-lank-')), root = path.join(base, 'slask'), outside = path.join(base, 'utanför');
  try {
    mkdirSync(path.join(outside, 'uppgift'), {recursive: true}); writeFileSync(path.join(outside, 'uppgift', 'offer.png'), 'v');
    mkdirSync(path.join(root, 'dockan', 'granska', 'väntar'), {recursive: true}); mkdirSync(path.join(root, 'dockan', 'pågår'));
    try { symlinkSync(outside, path.join(root, 'lank'), 'junction'); } catch { return t.skip('junctions unavailable on this machine'); }
    const lines: string[] = [], go = (arg: string) => klar(arg, {root, out: l => lines.push(l), err: l => lines.push(l)});
    assert.equal(go('lank/uppgift'), 1, lines.join('\n'));
    assert.ok(existsSync(path.join(outside, 'uppgift', 'offer.png')), 'what the link points at stays');
    assert.equal(go('dockan/GRANSKA'), 1);
    assert.ok(existsSync(path.join(root, 'dockan', 'granska', 'väntar')));
    assert.equal(go('dockan/pågår'), 0, lines.join('\n'));
    assert.ok(!existsSync(path.join(root, 'dockan', 'pågår')));
  } finally { rmSync(base, {recursive: true, force: true}); }
});

test('what was forgotten (not changed for three days) goes and the rest stays; --torr only lists', () => {
  const w = world();
  try {
    w.put('gammal/a/b.png'); w.put('lös.tmp'); w.put('granska/väntar-på-dom/film.mp4'); // what waits for Jakob's verdict stays
    const fresh = w.put('pågår/gammal-mapp/ny.txt'); utimesSync(fresh, LATER / 1000, LATER / 1000); // one new file keeps its whole entry
    const dry = w.go(['--torr']);
    assert.equal(dry.code, 0, dry.text);
    assert.match(dry.text, /raderas .* gammal\n.*lös\.tmp\n.*skulle radera 2 st/);
    assert.doesNotMatch(dry.text, /raderas .*(pågår|granska)/);
    assert.equal(w.go(['--timmar', '2000']).code, 0);
    assert.deepEqual(readdirSync(w.slask).sort(), ['gammal', 'granska', 'lös.tmp', 'pågår']);
    const run = w.go([]);
    assert.equal(run.code, 0, run.text);
    assert.match(run.text, /raderat 2 st .* 2 st behålls\.$/);
    assert.deepEqual(readdirSync(w.slask).sort(), ['granska', 'pågår']);
    assert.ok(existsSync(fresh));
    for (const bad of [['--timmar', '0'], ['--timmar', 'x'], ['--timmar'], ['--kor']]) assert.equal(w.go(bad).code, 1, bad.join(' '));
  } finally { w.done(); }
});

test('a link is removed as a link, and what it points at is never touched', t => {
  const w = world();
  try {
    const outside = path.join(w.base, 'utanför'); mkdirSync(outside); writeFileSync(path.join(outside, 'offer.png'), 'v');
    try {
      symlinkSync(outside, path.join(w.slask, 'länk'), 'junction');
      symlinkSync(outside, path.join(path.dirname(w.put('mapp/x.txt')), 'inre'), 'junction');
    } catch { return t.skip('junctions unavailable on this machine'); }
    const run = w.go([]);
    assert.equal(run.code, 0, run.text);
    assert.deepEqual(readdirSync(w.slask), []);
    assert.deepEqual(readdirSync(outside), ['offer.png']);
  } finally { w.done(); }
});

test('a drive root, the repo, a folder around it or one inside it is refused; a missing slask is nothing to clean', () => {
  const w = world();
  try {
    for (const slask of [path.parse(w.base).root, w.repo, w.base, path.join(w.repo, 'slask')]) {
      const r = w.go(['--torr'], {slask});
      assert.equal(r.code, 1, slask); assert.match(r.text, /Vägrar/);
    }
    const none = w.go([], {slask: path.join(w.base, 'saknas')});
    assert.equal(none.code, 0); assert.match(none.text, /finns inte; inget att städa/);
  } finally { w.done(); }
});

test('the whole slask (node slask/slask.ts stada): every project by the same rule; granska/ and the tool beside it stay', () => {
  const base = mkdtempSync(path.join(tmpdir(), 'casino-stada-')), root = path.join(base, 'slask');
  const put = (rel: string) => { const f = path.join(root, rel); mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, 'x'); return f; };
  try {
    put('slask.ts'); put('lös.txt'); put('a/gammal/x.ts'); put('a/granska/väntar/film.mp4'); put('b/gammal/lapp.json'); put('b/granska/y.png');
    const fresh = put('b/pågår/ny.ts'); utimesSync(fresh, LATER / 1000, LATER / 1000);
    const lines: string[] = [], go = (argv: string[]) => stadaAll(argv, {root, casino: base, now: LATER, out: l => lines.push(l), err: l => lines.push(l)});
    assert.equal(go(['--timmar', 'x']), 1);
    assert.equal(go(['--torr']), 0, lines.join('\n'));
    assert.deepEqual(readdirSync(path.join(root, 'a')).sort(), ['gammal', 'granska']);
    assert.equal(go([]), 0, lines.join('\n'));
    assert.deepEqual(readdirSync(root).sort(), ['a', 'b', 'lös.txt', 'slask.ts']);
    assert.deepEqual(readdirSync(path.join(root, 'a')), ['granska']);
    assert.deepEqual(readdirSync(path.join(root, 'b')).sort(), ['granska', 'pågår']);
    assert.ok(existsSync(path.join(root, 'a/granska/väntar/film.mp4')) && existsSync(fresh));
  } finally { rmSync(base, {recursive: true, force: true}); }
});
