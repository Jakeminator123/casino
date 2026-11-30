// Skyddar: att Biblioteket säger varför en liten bild saknas. Rutorna hämtar de små bilderna som <img>, som aldrig visar
// svarets text; förr stod skälet bara i serverns 404-svar (studion/server/lager-routes.ts miniatyr), som ingen såg, och
// ffmpegs eget ord kastades. Nu ger servern skälet i ord, och rutan hämtar det och visar det på sin ikon
// (studion/sidor/lib/bibliotek.ts litenFel, components/bibliotek/BibliotekView.tsx Liten).
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {miniatyr} from '../server/lager-routes.ts';
import {litenFel} from '../sidor/lib/bibliotek.ts';

const tmp = () => mkdtempSync(path.join(tmpdir(), 'bibliotek-'));

test('a film whose small picture cannot be made because ffmpeg is missing says so in words', async () => {
  const dir = tmp(), film = path.join(dir, 'film.mp4'), forr = process.env.FFMPEG;
  writeFileSync(film, 'ingen riktig film');
  process.env.FFMPEG = path.join(dir, 'finns-inte', 'ffmpeg.exe');
  try {
    await assert.rejects(miniatyr(film, 17, 1, path.join(dir, 'miniatyrer')), /ffmpeg finns inte på datorn/);
  } finally {
    if (forr === undefined) delete process.env.FFMPEG; else process.env.FFMPEG = forr;
    rmSync(dir, {recursive: true, force: true});
  }
});

const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';
const harFfmpeg = !spawnSync(ffmpeg, ['-version'], {stdio: 'ignore', windowsHide: true}).error;

test("ffmpeg's own words are the reason when it cannot read the film", {skip: harFfmpeg ? false : 'ffmpeg finns inte på datorn'}, async () => {
  const dir = tmp(), film = path.join(dir, 'film.mp4');
  writeFileSync(film, 'ingen riktig film');
  try {
    await assert.rejects(miniatyr(film, 17, 1, path.join(dir, 'miniatyrer')), /^Error: ffmpeg: .*Invalid data found when processing input$/);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('a picture that does not read gives the reason, and no half-made small picture is left', async () => {
  const dir = tmp(), bild = path.join(dir, 'bild.png'), ut = path.join(dir, 'miniatyrer');
  writeFileSync(bild, 'ingen riktig bild');
  try {
    await assert.rejects(miniatyr(bild, 17, 1, ut), (e: Error) => e.message.length > 0);
    assert.deepEqual(readdirSync(ut), []);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test("the page reads the server's reason for a missing small picture, and says when the server does not answer", async () => {
  const svarar = (status: number, body: string) => new Response(body, {status, headers: {'content-type': 'application/json'}});
  const svar = (status: number, body: string) => (async () => svarar(status, body)) as typeof fetch;
  let fragade = '';
  const med = (async (url: string) => { fragade = url; return svarar(404, JSON.stringify({error: 'Ingen liten bild: ffmpeg finns inte på datorn.'})); }) as typeof fetch;
  assert.equal(await litenFel('dockan/inspelningar/a.mp4', med), 'Ingen liten bild: ffmpeg finns inte på datorn.');
  assert.equal(fragade, '/api/lager/fil?p=dockan%2Finspelningar%2Fa.mp4&liten=1', 'the same address as the small picture');
  assert.match(await litenFel('a.mp4', svar(500, 'inte json')), /svar 500/);
  assert.match(await litenFel('a.mp4', svar(200, 'bildens byte')), /webbläsaren/, 'the picture came but did not show');
  assert.match(await litenFel('a.mp4', (async () => { throw new TypeError('fetch failed'); }) as typeof fetch), /Servern svarar inte/);
});
