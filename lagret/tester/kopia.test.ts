// Skyddar: hans data och regel 3 – kopian (lagret/kopia.ts) tar det som Git inte har och som inte går att göra om (proven,
// personernas bilder, liggarna över betalda anrop, loggarna över hans ord), aldrig nycklarna, aldrig filmen av livebordet utan --livefilmen,
// aldrig det Git har, och aldrig lås eller mappar åt sidan i .runtime/; hem igen skriver den aldrig över en fil som finns,
// och den vägrar en mapp i repot och en mapp som synkas till nätet.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {hamtaHem, kopieraUt, mappensFel} from '../kopia.ts';

const sandbox = () => {
  const bas = mkdtempSync(path.join(tmpdir(), 'kopia-')), repo = path.join(bas, 'casino'), disk = path.join(bas, 'disk');
  const put = (rot: string, rel: string, text: string) => { const abs = path.join(rot, rel); mkdirSync(path.dirname(abs), {recursive: true}); writeFileSync(abs, text); };
  for (const [rel, text] of Object.entries({
    'domen/prov/ett-prov/film.mp4': 'film', 'personen/bilder/viktor/front.png': 'bild', '.runtime/runway-api/ledger.json': '{}',
    '.runtime/extern-domare/liggare.jsonl': '{}', '.runtime/proof-notes.jsonl': '{}', '.runtime/runway-api/ledger.lock': 'lås', '.runtime/raderas/x/fil': 'åt sidan', '.runtime/tom-slask/cache.json': '{}',
    '.env': 'NYCKEL=hemlig', 'filmen/.env.local': 'NYCKEL=hemlig', 'live-bj/video/kalla.mp4': 'riktiga dealrar',
    'filmen/klipp/viktor-berg/plats4/a.mp4': 'klipp', 'scenen/media/rooms/rum.png': 'i git', 'scenen/media/rooms/ny.png': 'inte i git',
    'slask/dockan/arbete/x.png': 'arbete', 'personen/korningar/viktor/.env.local': 'NYCKEL=hemlig',
  })) put(repo, rel, text);
  return {repo, disk, put, git: new Set(['scenen/media/rooms/rum.png']), done: () => rmSync(bas, {recursive: true, force: true})};
};

test('a copy takes what cannot be made again, and never the keys, the live film, what Git has, locks or caches', () => {
  const s = sandbox();
  try {
    const u = kopieraUt(s.disk, {}, s.repo, s.git);
    assert.deepEqual(u.kopierade.sort(), ['.runtime/extern-domare/liggare.jsonl', '.runtime/proof-notes.jsonl', '.runtime/runway-api/ledger.json', 'domen/prov/ett-prov/film.mp4', 'personen/bilder/viktor/front.png', 'scenen/media/rooms/ny.png']);
    for (const inte of ['.env', 'filmen/.env.local', 'personen/korningar/viktor/.env.local','live-bj/video/kalla.mp4', 'scenen/media/rooms/rum.png', '.runtime/runway-api/ledger.lock', '.runtime/raderas/x/fil', '.runtime/tom-slask/cache.json', 'filmen/klipp/viktor-berg/plats4/a.mp4', 'slask/dockan/arbete/x.png'])
      assert.equal(existsSync(path.join(s.disk, inte)), false, inte);
    assert.deepEqual(kopieraUt(s.disk, {}, s.repo, s.git).kopierade, [], 'a second copy only takes what changed');
    assert.ok(kopieraUt(s.disk, {allt: true}, s.repo, s.git).kopierade.includes('filmen/klipp/viktor-berg/plats4/a.mp4'), '--allt takes the clips');
    assert.ok(kopieraUt(s.disk, {livefilmen: true}, s.repo, s.git).kopierade.includes('live-bj/video/kalla.mp4'), 'the live film only with --livefilmen');
  } finally { s.done(); }
});

test('home again adds what is missing and never writes over a file that is there', () => {
  const s = sandbox();
  try {
    kopieraUt(s.disk, {livefilmen: true}, s.repo, s.git);
    rmSync(path.join(s.repo, 'domen/prov'), {recursive: true});
    s.put(s.repo, '.runtime/runway-api/ledger.json', '{"ny": true}');
    rmSync(path.join(s.repo, 'live-bj/video'), {recursive: true});
    const u = hamtaHem(s.disk, {}, s.repo);
    assert.deepEqual(u.kopierade, ['domen/prov/ett-prov/film.mp4']);
    assert.deepEqual(u.skiljer, ['.runtime/runway-api/ledger.json']);
    assert.equal(readFileSync(path.join(s.repo, '.runtime/runway-api/ledger.json'), 'utf8'), '{"ny": true}', 'the file here stays');
    assert.equal(existsSync(path.join(s.repo, 'live-bj/video/kalla.mp4')), false, 'the live film comes home only with --livefilmen');
  } finally { s.done(); }
});

test('a copy goes to a disk: never into the repo, around it, or a folder synced to the net', () => {
  const s = sandbox();
  try {
    assert.match(mappensFel(path.join(s.repo, 'slask/kopia'), s.repo) ?? '', /i repot/);
    assert.match(mappensFel(path.dirname(s.repo), s.repo) ?? '', /i repot/);
    for (const moln of ['OneDrive', 'OneDrive - Företaget', 'Dropbox', 'Google Drive', 'iCloudDrive'].map(m => path.join(path.dirname(s.disk), m, 'kopia')))
      assert.match(mappensFel(moln, s.repo) ?? '', /synkas till nätet/, moln);
    assert.equal(mappensFel(s.disk, s.repo), null);
    assert.throws(() => kopieraUt(path.join(s.repo, 'x'), {}, s.repo, s.git), /i repot/);
  } finally { s.done(); }
});
