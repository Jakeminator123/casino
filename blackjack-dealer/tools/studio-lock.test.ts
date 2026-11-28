// Skyddar: publiceringsskyddet – kopian är låst bakom lösenord, inget kan skrivas.
import test, {type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, dirname, join} from 'node:path';
import {secrets, passwordsOf, signCookie, verifyCookie, samePassword, passwordScope, cookieScope, readCookies, TryLimit, MAX_AGE, COOKIE, TRIES, WINDOW} from '../cloud/studio/lock.ts';
import {gate, openOf, type GateContext, type MediaMap} from '../cloud/studio/gate.ts';
import {loginPage, safeNext} from '../cloud/studio/login-page.ts';

// Throwaway values for the tests only; the real ones live in the Vercel project's environment.
const key = 'k'.repeat(40), env = {DEALER_LOSEN: 'prov-losen', DEALER_KAKNYCKEL: key};
const now = 1_800_000_000; // seconds

function studioBuildFixture(t: TestContext) {
  const parent = realpathSync(tmpdir()), prefix = 'dealer-studio-lock-';
  const cwd = mkdtempSync(join(parent, prefix)), lock = join(cwd, '.next-build.lock');
  t.after(() => {
    const dir = realpathSync(cwd);
    assert.equal(dirname(dir), parent);
    assert.ok(basename(dir).startsWith(prefix));
    rmSync(dir, {recursive: true});
  });
  copyFileSync(new URL('../studio/scripts/build.mjs', import.meta.url), join(cwd, 'build.mjs'));
  const bin = join(cwd, 'node_modules', 'next', 'dist', 'bin');
  mkdirSync(bin, {recursive: true});
  writeFileSync(join(bin, 'next'), `
    console.log(JSON.stringify({pid: process.pid, owner: require('node:fs').readdirSync('.next-build.lock')[0],
      mode: process.env.NEXT_PUBLIC_DEALER_MODE ?? null, total: process.env.CIRCLE_NODE_TOTAL, args: process.argv.slice(2)}));
    process.exit(process.argv.length === 3 ? 0 : 17);
  `);
  const run = (args: string[] = [], timeout = 5000) => spawnSync(process.execPath, ['build.mjs', ...args], {
    cwd, timeout, encoding: 'utf8', env: {...process.env, NEXT_PUBLIC_DEALER_MODE: 'stray', CIRCLE_NODE_TOTAL: '30'},
  });
  return {lock, run};
}

test('local and snapshot builds cap workers and recover an identified exited owner', t => {
  const {lock, run} = studioBuildFixture(t);
  const local = run();
  assert.equal(local.status, 0, local.error?.message ?? local.stderr);
  const first = JSON.parse(local.stdout);
  assert.match(first.owner, new RegExp(`^owner-${local.pid}-`));
  assert.equal(first.pid, local.pid, 'the process building Next owns the lock');
  assert.deepEqual([first.total, first.mode, first.args], ['5', null, ['build']]);
  assert.equal(existsSync(lock), false, 'the Next CLI can exit directly and still release its lock');

  mkdirSync(lock);
  writeFileSync(join(lock, first.owner), '');
  const snapshot = run(['--snapshot']);
  assert.equal(snapshot.status, 0, snapshot.error?.message ?? snapshot.stderr);
  const second = JSON.parse(snapshot.stdout.trim().split(/\r?\n/).at(-1)!);
  assert.match(second.owner, new RegExp(`^owner-${snapshot.pid}-`));
  assert.deepEqual([second.total, second.mode, second.args], ['5', 'snapshot', ['build']]);
  assert.equal(existsSync(lock), false);
});

test('the lock stays shut without a password or with a short signing key', async () => {
  assert.equal(await secrets({DEALER_KAKNYCKEL: key}), null);
  assert.equal(await secrets({DEALER_LOSEN: 'x', DEALER_KAKNYCKEL: 'kort'}), null);
  assert.ok(await secrets(env));
});

test('a signed cookie holds until it expires, and only as it was signed', async () => {
  const s = (await secrets(env))!;
  const value = await signCookie(s, now + MAX_AGE);
  assert.match(value, /^v1\.\d+\.[A-Za-z0-9_-]{43}$/);
  assert.equal(await verifyCookie(s, value, now), true);
  // expired, and an expiry no signCookie with MAX_AGE writes
  assert.equal(await verifyCookie(s, value, now + MAX_AGE), false);
  assert.equal(await verifyCookie(s, await signCookie(s, now + MAX_AGE * 2), now), false);
  // tampered: the signature, the expiry, the form
  const [v, exp, sig] = value.split('.');
  const flipped = sig.slice(0, 10) + (sig[10] === 'A' ? 'B' : 'A') + sig.slice(11);
  assert.equal(await verifyCookie(s, `${v}.${exp}.${flipped}`, now), false);
  assert.equal(await verifyCookie(s, `${v}.${Number(exp) - 1}.${sig}`, now), false);
  for (const bad of ['', 'v1', `v2.${exp}.${sig}`, `v1.${exp}.${sig}=`, `v1.-5.${sig}`, null, undefined]) assert.equal(await verifyCookie(s, bad, now), false);
  // another key, or a new password, and every old cookie is worthless
  assert.equal(await verifyCookie((await secrets({...env, DEALER_KAKNYCKEL: 'q'.repeat(40)}))!, value, now), false);
  assert.equal(await verifyCookie((await secrets({...env, DEALER_LOSEN: 'nytt'}))!, value, now), false);
});

test('the password is compared whole', async () => {
  const s = (await secrets(env))!;
  assert.equal(await samePassword(s, 'prov-losen'), true);
  for (const wrong of ['', 'prov', 'prov-losen ', 'Prov-losen', 'prov-losen-prov-losen']) assert.equal(await samePassword(s, wrong), false);
});

test('DEALER_LOSEN may name several passwords, separated by commas; each opens, nothing else does', async () => {
  assert.deepEqual(passwordsOf(' ordet, ordt ,,ordet'), ['ordet', 'ordt']);
  assert.deepEqual(passwordsOf(undefined), []);
  assert.equal(await secrets({DEALER_LOSEN: ' , ', DEALER_KAKNYCKEL: key}), null, 'only commas and spaces: the lock stays shut');
  const s = (await secrets({DEALER_LOSEN: 'ordet,ordt', DEALER_KAKNYCKEL: key}))!;
  for (const right of ['ordet', 'ordt']) assert.equal(await samePassword(s, right), true, right);
  for (const wrong of ['', 'ordet,ordt', 'or', 'Ordet', 'ordt ', 'ordetordt', ',']) assert.equal(await samePassword(s, wrong), false, JSON.stringify(wrong));
  // one password signs as before; adding or taking one away makes every cookie worthless
  const one = (await secrets(env))!, value = await signCookie(one, now + 60);
  assert.equal(await verifyCookie((await secrets({...env, DEALER_LOSEN: ' prov-losen '}))!, value, now), true);
  assert.equal(await verifyCookie((await secrets({...env, DEALER_LOSEN: 'prov-losen,ordt'}))!, value, now), false);
  assert.equal(await verifyCookie(s, await signCookie((await secrets({DEALER_LOSEN: 'ordt', DEALER_KAKNYCKEL: key}))!, now + 60), now), false);
});

test('at most ten tries per address per ten minutes', () => {
  const limit = new TryLimit();
  for (let i = 0; i < TRIES; i++) assert.equal(limit.take('1.2.3.4', 1000 + i).ok, true);
  const stop = limit.take('1.2.3.4', 2000);
  assert.equal(stop.ok, false);
  assert.ok(stop.wait > 0 && stop.wait <= WINDOW);
  assert.equal(limit.take('5.6.7.8', 2000).ok, true, 'another address has its own count');
  assert.equal(limit.take('1.2.3.4', 1000 + WINDOW).ok, true, 'the oldest try has left the window');
  limit.clear('1.2.3.4');
  for (let i = 0; i < TRIES; i++) assert.equal(limit.take('1.2.3.4', 3000).ok, true);
  // a full table drops its oldest address instead of growing
  const small = new TryLimit(1, WINDOW, 2);
  small.take('a', 0); small.take('b', 0); small.take('c', 0);
  assert.equal(small.take('a', 1).ok, true);
});

test('cookies are read by name and the login page never carries the password', () => {
  assert.equal(readCookies(`x=1; ${COOKIE}=v1.2.abc; ${COOKIE}=second`).get(COOKIE), 'v1.2.abc');
  const page = loginPage({next: '/studio/karta/', error: 'wrong'});
  assert.match(page, /Dealer Studio · Lösenord/);
  assert.match(page, /Fel lösenord/);
  assert.doesNotMatch(page, /prov-losen/);
  assert.match(loginPage({next: '"><script>'}), /value="&quot;&gt;&lt;script&gt;"/);
  assert.equal(safeNext('//evil.example/'), '/studio/');
  assert.equal(safeNext('https://evil.example/'), '/studio/');
  assert.equal(safeNext('/\\evil'), '/studio/');
  assert.equal(safeNext('/api/login'), '/studio/');
  assert.equal(safeNext('/studio/karta/?kant=x'), '/studio/karta/?kant=x');
});

// ── The gate as the middleware runs it ──────────────────────────────────────
const film = '/assets/motions/paow-p4-c1-deal-01/source.mp4';
const media: MediaMap = {[film]: {url: 'https://store.public.blob.vercel-storage.com/studio/' + 'a'.repeat(64) + '.mp4', type: 'video/mp4', bytes: 10, sha256: 'a'.repeat(64)}};
const context = (over: Partial<GateContext> = {}): GateContext => ({env, media, limiter: new TryLimit(), now: () => now * 1000, ...over});
const ask = (path: string, init: RequestInit = {}) => new Request('https://kopia.example' + path, init);
const login = (losen: string, next = '/studio/karta/', ip = '9.9.9.9') => ask('/api/login', {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded', 'x-real-ip': ip}, body: new URLSearchParams({losen, next}).toString()});
const cookieOf = (response: Response) => /dealer_studio=([^;]+)/.exec(response.headers.get('set-cookie') ?? '')?.[1] ?? null;

test('without the cookie every address answers with the login page; robots.txt passes', async () => {
  const ctx = context();
  for (const path of ['/studio/', '/api/clip-bank', film, '/meta.json', '/scene3d-view.js', '/studio/_next/static/chunks/a.js']) {
    const answer = await gate(ask(path), ctx);
    assert.equal(answer.status, 401, path);
    assert.match(await answer.text(), /Dealer Studio · Lösenord/, path);
    assert.equal(answer.headers.get('x-middleware-next'), null);
    assert.equal(answer.headers.get('x-middleware-rewrite'), null);
    assert.equal(answer.headers.get('x-robots-tag'), 'noindex, nofollow');
  }
  assert.equal((await gate(ask('/robots.txt'), ctx)).headers.get('x-middleware-next'), '1');
  assert.equal((await gate(ask('/login'), ctx)).status, 200);
  const shut = await gate(ask('/studio/'), context({env: {}}));
  assert.equal(shut.status, 503);
});

test('a wrong password does not get in; the right one sets a locked-down cookie and returns to the page', async () => {
  const ctx = context();
  const wrong = await gate(login('fel'), ctx);
  assert.equal(wrong.status, 401);
  assert.equal(wrong.headers.get('set-cookie'), null);
  const right = await gate(login('prov-losen'), ctx);
  assert.equal(right.status, 303);
  assert.equal(right.headers.get('location'), '/studio/karta/');
  const set = right.headers.get('set-cookie') ?? '';
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', `Max-Age=${MAX_AGE}`, 'Path=/']) assert.ok(set.includes(part), part);
  const cookie = cookieOf(right)!;
  const page = await gate(ask('/studio/', {headers: {cookie: `${COOKIE}=${cookie}`}}), ctx);
  assert.equal(page.headers.get('x-middleware-next'), '1');
  const movie = await gate(ask(film, {headers: {cookie: `${COOKIE}=${cookie}`, range: 'bytes=0-1'}}), context({env: {...env, DEALER_MEDIA_MODE: 'rewrite'}}));
  assert.equal(movie.headers.get('x-middleware-rewrite'), media[film].url, 'rewrite only when asked for');
  // the copy writes nothing, whatever is sent
  for (const method of ['PUT', 'POST', 'DELETE', 'PATCH']) assert.equal((await gate(ask('/api/clip-bank/review/x', {method, headers: {cookie: `${COOKIE}=${cookie}`}}), ctx)).status, 405, method);
  // a stranger's next is not followed
  assert.equal((await gate(login('prov-losen', '//evil.example/x'), ctx)).headers.get('location'), '/studio/');
});

test('the eleventh try in ten minutes is refused, even with the right password', async () => {
  const ctx = context();
  for (let i = 0; i < TRIES; i++) assert.equal((await gate(login('fel', '/studio/', '7.7.7.7'), ctx)).status, 401);
  const stopped = await gate(login('prov-losen', '/studio/', '7.7.7.7'), ctx);
  assert.equal(stopped.status, 429);
  assert.ok(Number(stopped.headers.get('retry-after')) > 0);
  assert.equal(stopped.headers.get('set-cookie'), null);
  assert.equal((await gate(login('prov-losen', '/studio/', '8.8.8.8'), ctx)).status, 303);
});

test('a film not yet uploaded is a 503, and a film is fetched from Blob with its Range and answered as private', async () => {
  const s = (await secrets(env))!, cookie = `${COOKIE}=${await signCookie(s, now + 60)}`;
  const empty = await gate(ask(film, {headers: {cookie}}), context({media: {[film]: {...media[film], url: null}}}));
  assert.equal(empty.status, 503);
  let seen: string | null = null;
  const fakeFetch = (async (_url: string, init: RequestInit) => { seen = new Headers(init.headers).get('range'); return new Response('ab', {status: 206, headers: {'content-range': 'bytes 0-1/10', 'content-length': '2'}}); }) as typeof fetch;
  const proxied = await gate(ask(film, {headers: {cookie, range: 'bytes=0-1'}}), context({fetch: fakeFetch}));
  assert.equal(seen, 'bytes=0-1');
  assert.equal(proxied.status, 206);
  assert.equal(proxied.headers.get('content-range'), 'bytes 0-1/10');
  assert.equal(proxied.headers.get('content-type'), 'video/mp4');
  assert.equal(proxied.headers.get('cache-control'), 'private, max-age=86400', 'no CDN keeps a film: its first range would be served for every range');
  assert.equal(proxied.headers.get('x-middleware-rewrite'), null);
  assert.equal(await proxied.text(), 'ab');
});

// Jakob 2026-11-14: "Se till att den inte är lösenordsskyddad", "ta bort lösenordet "ordet" för sidan nu".
test('the session status reports only cookie access and leaves the inbox protected', async () => {
  const ctx = context({env: {...env, DEALER_OPPEN: 'allt'}});
  const all = cookieOf(await gate(login(env.DEALER_LOSEN), ctx))!;
  for (const [cookie, access, status] of [[null, 'none', 401], ['invalid', 'none', 401], [all, 'all', 200]] as const) {
    const headers = cookie ? {cookie: `${COOKIE}=${cookie}`} : undefined;
    const response = await gate(ask('/api/session', {headers}), ctx);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('set-cookie'), null);
    assert.deepEqual(await response.json(), {access});
    const inbox = await gate(ask('/api/onskemal', {headers}), ctx);
    assert.equal(inbox.status, status);
    assert.equal(inbox.headers.get('x-middleware-next'), status === 200 ? '1' : null);
  }
  const anonymous = await gate(ask('/api/session'), context());
  assert.deepEqual(await anonymous.json(), {access: 'none'}, 'the status works on the locked copy too');
  const head = await gate(ask('/api/session', {method: 'HEAD'}), ctx);
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.equal((await gate(ask('/api/session', {method: 'POST'}), ctx)).status, 405);
});

test('a copy the project has opened is read without a password; the bot and every write stay locked, and the game\'s words open nothing', async () => {
  assert.equal(openOf({}), null); assert.equal(openOf({DEALER_OPPEN: 'allt'}), 'all'); assert.equal(openOf({DEALER_OPPEN: ' Allt '}), 'all');
  for (const word of ['', '1', 'ja', 'true', 'all', 'open', 'spel']) assert.equal(openOf({DEALER_OPPEN: word}), null, `"${word}" opens nothing`);
  const reads = async (ctx: GateContext, path: string, init: RequestInit = {}) => { const answer = await gate(ask(path, init), ctx); return answer.headers.get('x-middleware-next') === '1' ? 'passes' : answer.status === 303 ? `to ${answer.headers.get('location')}` : String(answer.status); };
  const fetched = {fetch: async () => new Response('ab', {status: 206, headers: {'content-range': 'bytes 0-1/10'}})};
  // 'spel', which once opened the game alone, keeps the copy shut
  const shut = context({env: {...env, DEALER_OPPEN: 'spel'}, ...fetched});
  for (const path of ['/studio/', '/casino', '/trailer', '/scene3d-view.js', '/api/clip-bank']) assert.equal(await reads(shut, path), '401', path);
  // open for all of it: every page passes, and the game's former doors are no doors
  const all = context({env: {...env, DEALER_OPPEN: 'allt'}, ...fetched});
  for (const path of ['/studio/', '/studio/karta/', '/', '/api/clip-bank', '/api/proofs', '/meta.json', '/casino', '/trailer']) assert.equal(await reads(all, path), 'passes', path);
  assert.equal((await gate(ask(film), all)).status, 206);
  // the bot and the inbox write and cost: never without the whole copy's cookie, and nothing else is written either
  for (const path of ['/api/bot', '/api/utkast', '/api/onskemal']) assert.equal((await gate(ask(path, {method: 'POST'}), all)).status, 401, path);
  assert.equal((await gate(ask('/api/onskemal'), all)).status, 401, 'the inbox is not read either');
  assert.equal((await gate(ask('/api/clip-bank/review/x', {method: 'POST'}), all)).status, 405);
  // a login still works on an open copy and its cookie reaches the bot
  const whole = `${COOKIE}=${cookieOf(await gate(login('prov-losen'), all))!}`;
  assert.equal(await reads(all, '/api/bot', {method: 'POST', headers: {cookie: whole}}), 'passes');
  // every answer of an open copy still asks search engines to stay away, and without a password in the project it stays shut
  assert.equal((await gate(ask('/studio/'), all)).headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal((await gate(ask('/studio/'), context({env: {DEALER_OPPEN: 'allt'}}))).status, 503);
});
