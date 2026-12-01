import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, unlink, writeFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {kortlagen, skapaKortlagen} from '../server/kortlagen.ts';
import {cardCorners, type Vec3} from '../../standarden/space.ts';
import {dockorna} from '../../dockan/editor/dockval.ts';
import type {Motion} from '../../dockan/editor/rorelse.ts';

const mapp = path.resolve(import.meta.dirname,'../../dockan/rorelser');
const text = (namn: string) => readFile(path.join(mapp,namn+'.json'),'utf8');

test('alla dockors faktiska kortlägen öppnar den egna landningsrutan i samma giv', async () => {
  for (const docka of dockorna()) {
    const svar = await kortlagen(docka);
    assert.deepEqual(svar.saknas,[]);
    assert.equal(new Set(svar.lagen.map(l=>l.id)).size,56);
    for (const k of svar.lagen) {
      const m: Motion = JSON.parse(await text(k.fil)), kort = m.frames[k.ruta].card;
      assert.deepEqual(kort,m.frames.at(-1)!.card,k.id);
      assert.deepEqual([k.x,k.z],[kort.c[0],kort.c[2]]);
      const [a,,,d] = cardCorners([k.x,0,k.z],k.vinkel);
      const l = kort.l as Vec3;
      // Kartans långkant är parallell med den verkliga, även för en nedvänd baksida.
      assert.ok(Math.abs((d[0]-a[0])*l[2]-(d[2]-a[2])*l[0])<1e-10,k.id);
      const adress = new URL(k.oppna,'http://localhost');
      assert.equal(adress.searchParams.get('giv'),k.fil);
      assert.equal(adress.searchParams.get('docka'),docka);
      assert.equal(Number(adress.searchParams.get('t')),k.ruta/k.fps);
      assert.equal(adress.searchParams.has('spela'),false);
    }
    const reg = JSON.parse(await text('samling-'+docka));
    assert.equal(svar.lagen.find(k=>k.id==='P7.C1')!.fil,reg.forval.p7);
    assert.equal(svar.lagen.find(k=>k.id==='P7.C7')!.fil,reg.rader['P7.C7'].bytet);
  }
});

test('registret och ändrade givhalvor styr cachen, saknade landningar får inget mallkort', async t => {
  const tmp = await mkdtemp(path.join(os.tmpdir(),'casinokort-'));
  t.after(()=>rm(tmp,{recursive:true,force:true}));
  const regnamn = 'samling-grund', reg = JSON.parse(await text(regnamn));
  const hel = reg.forval.p7, andra = reg.rader['P7.C7'].bytet, forsta = reg.rader['P7.C7'].tillBytet;
  const spara = (n: string, v: string) => writeFile(path.join(tmp,n+'.json'),v);
  await Promise.all([regnamn,hel,andra,forsta].map(async n=>spara(n,await text(n))));
  const lasa: string[] = [];
  const api = skapaKortlagen(tmp,async fil => {lasa.push(path.basename(fil,'.json'));return readFile(fil,'utf8');});
  const [a,b] = await Promise.all([api('grund'),api('grund')]);
  assert.deepEqual(a,b);
  assert.deepEqual(a.lagen.map(k=>k.id),['P7.C1','P7.C7']);
  assert.equal(a.saknas.length,54);
  assert.equal(new Set(lasa).size,lasa.length);
  lasa.length=0;
  await api('grund');
  assert.deepEqual(lasa,[]);

  const m: Motion = JSON.parse(await text(hel)), slut = m.frames.length-1;
  // Kortet skjuts lite till efter rests. Länken måste visa dess nya slutpunkt.
  m.frames[slut].card.c[0] += 0.019;
  await spara(hel,JSON.stringify(m));
  const flyttad = (await api('grund')).lagen.find(k=>k.id==='P7.C1')!;
  assert.equal(flyttad.x,m.frames[slut].card.c[0]);
  assert.equal(flyttad.ruta,slut);
  assert.deepEqual(lasa,[hel]);

  const alternativ = hel+'-alternativ';
  await spara(alternativ,await text(hel));
  reg.forval.p7=alternativ;
  await spara(regnamn,JSON.stringify(reg));
  assert.equal((await api('grund')).lagen[0].fil,alternativ);
  await unlink(path.join(tmp,forsta+'.json'));
  assert.ok((await api('grund')).saknas.includes('P7.C7'));
  await spara(forsta,await text(forsta));
  m.rests=-1;
  await spara(alternativ,JSON.stringify(m));
  const sista = await api('grund');
  assert.ok(sista.saknas.includes('P7.C1'));
  assert.deepEqual(sista.lagen.map(k=>k.id),['P7.C7']);
});
