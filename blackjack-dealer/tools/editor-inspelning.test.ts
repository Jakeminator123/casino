// Skyddar: att två inspelningar i dockans editor (standarddocka/editor/inspelning.ts, editorns server) aldrig skriver samma
// fil. Varje inspelning skriver sin film under ett tillfälligt namn som bär dess eget id (förut delade alla i serverns
// process samma), och medan en inspelning med ett namn pågår vägras en till med samma namn (409) i stället för att de
// skriver över varandra. FFmpeg byts här mot ett litet Node-program som skriver det det får.
//   node --test tools/editor-inspelning.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {inspelningar, type Gor} from '../../standarddocka/editor/inspelning.ts';

/** I stället för FFmpeg: det som kommer på ingången skrivs som det är till den tillfälliga filen. */
const kopiera: Gor = temp => spawn(process.execPath, ['-e', 'process.stdin.pipe(require("node:fs").createWriteStream(process.argv[1]))', temp], {stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true});
const id = (s: {data?: unknown}) => (s.data as {id: string}).id;

test('each recording writes under a temporary name that carries its own id', async () => {
  const rot = mkdtempSync(path.join(tmpdir(), 'editor-inspelning-')), temp: string[] = [];
  try {
    const rec = inspelningar(rot, 'klipp/', (t, fps) => { temp.push(t); return kopiera(t, fps); });
    const a = await rec.start('live-lyft-danilo-p4-hela-kameran-danilo', 30), b = await rec.start('live-lyft-danilo-p4-hela-plats-1-danilo', 30);
    assert.equal(a.kod, 200); assert.equal(b.kod, 200); assert.notEqual(id(a), id(b));
    assert.deepEqual(temp.map(t => path.basename(t)), [`live-lyft-danilo-p4-hela-kameran-danilo.mp4.${id(a)}.tmp`, `live-lyft-danilo-p4-hela-plats-1-danilo.mp4.${id(b)}.tmp`]);
    assert.equal((await rec.ruta(id(a), Buffer.from('bild a'))).kod, 200);
    const klar = await rec.klar(id(a));
    assert.equal(klar.kod, 200);
    assert.equal(readFileSync(path.join(rot, 'klipp', 'live-lyft-danilo-p4-hela-kameran-danilo.mp4'), 'utf8'), 'bild a');
    assert.ok(!existsSync(temp[0]), 'den tillfälliga filen har bytt namn');
    assert.equal((await rec.avbryt(id(b))).kod, 200); assert.ok(!existsSync(temp[1]), 'en avbruten tas bort');
  } finally { rmSync(rot, {recursive: true, force: true}); }
});

test('a second session that wants the same final name while the first runs is refused with 409 and a plain message', async () => {
  const rot = mkdtempSync(path.join(tmpdir(), 'editor-inspelning-'));
  try {
    const rec = inspelningar(rot, 'klipp/', kopiera);
    const forsta = await rec.start('live-lyft-grund-p4-danilo-hela-kameran-grund', 30);
    assert.equal(forsta.kod, 200);
    const andra = await rec.start('live-lyft-grund-p4-danilo-hela-kameran-grund', 30);
    assert.equal(andra.kod, 409);
    assert.match(andra.text ?? '', /live-lyft-grund-p4-danilo-hela-kameran-grund pågår redan/);
    assert.equal(rec.pagaende().length, 1, 'den andra startade ingenting');
    // När den första är klar får samma namn spelas in igen (och skriver över filmen).
    await rec.ruta(id(forsta), Buffer.from('ett')); assert.equal((await rec.klar(id(forsta))).kod, 200);
    const igen = await rec.start('live-lyft-grund-p4-danilo-hela-kameran-grund', 30);
    assert.equal(igen.kod, 200);
    await rec.ruta(id(igen), Buffer.from('två')); assert.equal((await rec.klar(id(igen))).kod, 200);
    assert.equal(readFileSync(path.join(rot, 'klipp', 'live-lyft-grund-p4-danilo-hela-kameran-grund.mp4'), 'utf8'), 'två');
  } finally { rmSync(rot, {recursive: true, force: true}); }
});
