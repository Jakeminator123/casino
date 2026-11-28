// Skyddar: att inspelningarna i dockans editor (standarddocka/editor/inspelning.ts, editorns server) aldrig skriver samma
// fil och aldrig håller ett namn upptaget för alltid. Varje inspelning skriver sin film under ett tillfälligt namn som bär
// dess eget id, och medan en inspelning med ett namn pågår vägras en till med samma namn (409). En som sidan lämnade mitt i
// (inga bilder på en minut) stängs när en ny med samma namn börjar, med sin halva film; en som håller på att bli klar rörs
// aldrig. Går namnbytet till den färdiga filmen inte blir inget tillfälligt kvar. Och sidan avbryter sin inspelning när
// den går (inspelning-sidan.ts). FFmpeg byts här mot små Node-program.
//   node --test tools/editor-inspelning.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, type ChildProcessByStdio} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import type {Readable, Writable} from 'node:stream';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {inspelningar, STILLA, type Gor} from '../../standarddocka/editor/inspelning.ts';
import {avbrytNarSidanGar} from '../../standarddocka/editor/inspelning-sidan.ts';

/** I stället för FFmpeg: det som kommer på ingången skrivs som det är till den tillfälliga filen. */
const kopiera: Gor = temp => spawn(process.execPath, ['-e', 'process.stdin.pipe(require("node:fs").createWriteStream(process.argv[1]))', temp], {stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true});
/** Ett FFmpeg som aldrig blir klart av sig självt (det skriver en tillfällig fil och väntar tills det stängs). */
const fastnar = (barn: ChildProcessByStdio<Writable, null, Readable>[]): Gor => temp => { const c = spawn(process.execPath, ['-e', 'require("node:fs").writeFileSync(process.argv[1], "halv"); process.stdin.resume(); setInterval(() => {}, 1000)', temp], {stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true}); barn.push(c); return c; };
const id = (s: {data?: unknown}) => (s.data as {id: string}).id;
const medRot = async (gor: (rot: string) => Promise<void>) => { const rot = mkdtempSync(path.join(tmpdir(), 'editor-inspelning-')); try { await gor(rot); } finally { rmSync(rot, {recursive: true, force: true, maxRetries: 5}); } };
const tmp = (rot: string) => readdirSync(path.join(rot, 'klipp')).filter(f => f.endsWith('.tmp'));

test('each recording writes under a temporary name that carries its own id', () => medRot(async rot => {
  const temp: string[] = [], rec = inspelningar(rot, {klipp: 'klipp/', gor: (t, fps) => { temp.push(t); return kopiera(t, fps); }});
  const a = await rec.start('live-lyft-danilo-p4-hela-kameran-danilo', 30), b = await rec.start('live-lyft-danilo-p4-hela-plats-1-danilo', 30);
  assert.equal(a.kod, 200); assert.equal(b.kod, 200); assert.notEqual(id(a), id(b));
  assert.deepEqual(temp.map(t => path.basename(t)), [`live-lyft-danilo-p4-hela-kameran-danilo.mp4.${id(a)}.tmp`, `live-lyft-danilo-p4-hela-plats-1-danilo.mp4.${id(b)}.tmp`]);
  assert.equal((await rec.ruta(id(a), Buffer.from('bild a'))).kod, 200);
  assert.equal((await rec.klar(id(a))).kod, 200);
  assert.equal(readFileSync(path.join(rot, 'klipp', 'live-lyft-danilo-p4-hela-kameran-danilo.mp4'), 'utf8'), 'bild a');
  assert.ok(!existsSync(temp[0]), 'den tillfälliga filen har bytt namn');
  assert.equal((await rec.avbryt(id(b))).kod, 200); assert.ok(!existsSync(temp[1]), 'en avbruten tas bort');
}));

test('a second session that wants the same final name while the first runs is refused with 409 and a plain message', () => medRot(async rot => {
  const rec = inspelningar(rot, {klipp: 'klipp/', gor: kopiera}), namn = 'live-lyft-grund-p4-danilo-hela-kameran-grund';
  const forsta = await rec.start(namn, 30);
  assert.equal(forsta.kod, 200);
  const andra = await rec.start(namn, 30);
  assert.equal(andra.kod, 409);
  assert.match(andra.text ?? '', /live-lyft-grund-p4-danilo-hela-kameran-grund pågår redan/);
  assert.equal(rec.pagaende().length, 1, 'den andra startade ingenting');
  // När den första är klar får samma namn spelas in igen (och skriver över filmen).
  await rec.ruta(id(forsta), Buffer.from('ett')); assert.equal((await rec.klar(id(forsta))).kod, 200);
  const igen = await rec.start(namn, 30);
  assert.equal(igen.kod, 200);
  await rec.ruta(id(igen), Buffer.from('två')); assert.equal((await rec.klar(id(igen))).kod, 200);
  assert.equal(readFileSync(path.join(rot, 'klipp', `${namn}.mp4`), 'utf8'), 'två');
}));

test('a recording the page left stands still: after a minute a new one with the same name takes it over and removes its half film', () => medRot(async rot => {
  let nu = 0; const rec = inspelningar(rot, {klipp: 'klipp/', gor: kopiera, klocka: () => nu}), namn = 'live-lyft-danilo-p4-hela-kameran-danilo';
  const lamnad = await rec.start(namn, 30); await rec.ruta(id(lamnad), Buffer.from('halv'));
  const halv = `${namn}.mp4.${id(lamnad)}.tmp`;
  for (let i = 0; i < 100 && !tmp(rot).includes(halv); i++) await new Promise(r => setTimeout(r, 30));
  assert.ok(tmp(rot).includes(halv), 'den övergivna har skrivit en halv film');
  nu = STILLA / 2; assert.equal((await rec.start(namn, 30)).kod, 409, 'en som nyss skickade en bild pågår');
  nu = STILLA + 1000; const ny = await rec.start(namn, 30);
  assert.equal(ny.kod, 200, 'en som har stått still en minut tas över');
  assert.deepEqual(rec.pagaende().map(x => x.id), [id(ny)]);
  assert.ok(!tmp(rot).includes(halv), 'den övergivnas halva film är borta');
  assert.equal((await rec.ruta(id(lamnad), Buffer.from('för sent'))).kod, 404, 'den övergivna tar inte emot fler bilder');
  await rec.ruta(id(ny), Buffer.from('hel')); assert.equal((await rec.klar(id(ny))).kod, 200);
  assert.equal(readFileSync(path.join(rot, 'klipp', `${namn}.mp4`), 'utf8'), 'hel');
}));

test('an abandoned recording found by a start that gets 409 for another, live one is still closed, with its half film', () => medRot(async rot => {
  let nu = 0; const barn: ChildProcessByStdio<Writable, null, Readable>[] = [], rec = inspelningar(rot, {klipp: 'klipp/', gor: fastnar(barn), klocka: () => nu});
  const lamnad = await rec.start('live-lyft-danilo-p2-hela-plats-2-danilo', 30), halv = `live-lyft-danilo-p2-hela-plats-2-danilo.mp4.${id(lamnad)}.tmp`;
  for (let i = 0; i < 100 && !tmp(rot).includes(halv); i++) await new Promise(r => setTimeout(r, 30));
  assert.ok(tmp(rot).includes(halv), 'den övergivna har skrivit en halv film');
  nu = STILLA - 1000; const levande = await rec.start('live-lyft-danilo-p4-hela-kameran-danilo', 30); await rec.ruta(id(levande), Buffer.from('bild'));
  nu = STILLA + 1000;
  assert.equal((await rec.start('live-lyft-danilo-p4-hela-kameran-danilo', 30)).kod, 409, 'den levande med samma namn pågår');
  assert.deepEqual(rec.pagaende().map(x => x.id), [id(levande)], 'den övergivna står inte kvar');
  assert.ok(barn[0].exitCode !== null || barn[0].signalCode !== null, 'den övergivnas FFmpeg är stängt');
  assert.ok(!tmp(rot).includes(halv), 'den övergivnas halva film är borta');
  assert.equal((await rec.avbryt(id(levande))).kod, 200);
}));

test('a recording that is being finished is never taken over or aborted, however long it takes', () => medRot(async rot => {
  let nu = 0; const barn: ChildProcessByStdio<Writable, null, Readable>[] = [], rec = inspelningar(rot, {klipp: 'klipp/', gor: fastnar(barn), klocka: () => nu}), namn = 'live-lyft-danilo-p4-hela-kameran-danilo';
  const a = await rec.start(namn, 30); await rec.ruta(id(a), Buffer.from('bild'));
  const klar = rec.klar(id(a));
  nu = 10 * STILLA;
  assert.equal((await rec.start(namn, 30)).kod, 409, 'en som blir klar tas inte över');
  assert.equal((await rec.avbryt(id(a))).kod, 409, 'och avbryts inte');
  assert.equal(barn.length, 1, 'ingen ny inspelning startade');
  barn[0].kill(); // (FFmpeg som dör: klar svarar med felet och tar bort det halva)
  assert.equal((await klar).kod, 500);
  assert.deepEqual(tmp(rot), []);
}));

test('when the finished film cannot be put in place, its temporary file is removed', () => medRot(async rot => {
  const rec = inspelningar(rot, {klipp: 'klipp/', gor: kopiera}), namn = 'live-lyft-danilo-p4-hela-kameran-danilo';
  const a = await rec.start(namn, 30); await rec.ruta(id(a), Buffer.from('bild'));
  mkdirSync(path.join(rot, 'klipp', `${namn}.mp4`)); writeFileSync(path.join(rot, 'klipp', `${namn}.mp4`, 'i-vagen'), ''); // (där filmen ska ligga står en mapp)
  const svar = await rec.klar(id(a));
  assert.equal(svar.kod, 500); assert.match(svar.text ?? '', /kunde inte läggas/);
  assert.deepEqual(tmp(rot), [], 'inget tillfälligt kvar');
  assert.deepEqual(rec.pagaende(), []);
}));

test('the page sends the abort for its running recording when it goes away, and the name is free again', () => medRot(async rot => {
  const rec = inspelningar(rot, {klipp: 'klipp/', gor: kopiera}), namn = 'live-lyft-danilo-p4-hela-kameran-danilo', skickat: string[] = [];
  let gar: (() => void) | undefined, pagar: string | null = null;
  avbrytNarSidanGar({addEventListener: (typ, gor) => { if (typ === 'pagehide') gar = gor; }}, () => pagar, url => { skickat.push(url); return true; });
  assert.ok(gar, 'sidan lyssnar på att den går');
  gar(); assert.deepEqual(skickat, [], 'utan inspelning skickas inget');
  const a = await rec.start(namn, 30); pagar = id(a); await rec.ruta(id(a), Buffer.from('halv'));
  gar(); assert.deepEqual(skickat, [`/inspelning/${id(a)}/avbryt`]);
  // (servern tar emot det: /inspelning/<id>/avbryt)
  assert.equal((await rec.avbryt(/^\/inspelning\/([a-z0-9]+)\/avbryt$/.exec(skickat[0])![1])).kod, 200);
  assert.deepEqual(tmp(rot), [], 'den halva filmen är borta');
  const igen = await rec.start(namn, 30);
  assert.equal(igen.kod, 200, 'namnet är fritt igen');
  assert.equal((await rec.avbryt(id(igen))).kod, 200);
}));
