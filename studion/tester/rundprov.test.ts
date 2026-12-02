import test from 'node:test';
import assert from 'node:assert/strict';
import {provrundan} from '../server/rundprov.ts';
import {kortlageVid} from '../../dockan/editor/kortlage.ts';
import {sekvens, type Motion} from '../../dockan/editor/rorelse.ts';
import {readFile} from 'node:fs/promises';
import {rundval} from '../../dockan/editor/rundprov.ts';

test('spelbara beslut och insamling använder exakt samma runda som länken till Viktor', async () => {
  const p = await provrundan('viktor','23000400','vanlig');
  assert.deepEqual(p.fel, []);
  assert.equal(p.kort, 9);
  assert.equal(p.iLadan, 9);
  assert.equal(p.hoppMm, 0);
  assert.deepEqual(p.delar.map(d=>d.namn), ['Öppningsgiv','Beslut vid plats 1','Extrakort till plats 1','Beslut vid plats 5','Extrakort till plats 5','Vänd dealerns dolda kort','Samla till slasken','Tillbaka till vilan']);
  const lank = new URL(p.oppna,'http://localhost').searchParams;
  assert.equal(lank.get('rundkort'),'23000400');
  assert.equal(lank.get('rundlage'),'vanlig');
  const ord = lank.get('sekvens')!.split(',');
  assert.equal(ord.length, p.delar.flatMap(d=>d.steg).length);
  const steg = p.delar.flatMap(d=>d.steg);
  assert.ok(steg.every(s=>typeof s.underlag==='string'));
  const forsta = steg.find(s=>s.till==='A3P1C1')!;
  assert.deepEqual(forsta.via.map(({ankare,tid})=>({ankare,tid})),[{ankare:'A2M',tid:58/p.fps}]);
  const bytet = forsta.via[0].kortlage;
  assert.ok(bytet.sakert);
  assert.deepEqual([bytet.paFilten, bytet.iHanden, bytet.aktivtKort?.hander], [[], 1, ['R','L']]);
  assert.ok(forsta.efter.sakert);
  assert.deepEqual(forsta.efter.paFilten, ['P1.C1']);
  // When the dealer reveals the hidden card its projected area must narrow through the turn.
  const vand = p.delar.find(d=>d.namn==='Vänd dealerns dolda kort')!;
  const vridna = p.rutor.filter(f=>f.t>=vand.start && f.t<=vand.slut).flatMap(f=>f.kort.map(id=>p.ytor[id])).filter(y=>y.length===8);
  assert.ok(vridna.some(([, , , , ax,az,lx,lz])=>Math.abs(ax*lz-az*lx)<0.4));
  assert.ok(ord.includes('peka-p5') && !ord.includes('peka-p2'));
  assert.equal(p.delar.at(-1)!.till,'A1');
  assert.equal(p.rutor.at(-1)!.iLadan,9);
  assert.equal(p.rutor.length, Math.round(p.sekunder*p.fps)+1);
  for (let i=1;i<p.delar.length;i++) {
    assert.equal(p.delar[i-1].slut,p.delar[i].start);
    assert.equal(p.delar[i-1].till,p.delar[i].fran);
  }
});

test('upptagen delar bildruta och kortläge från dealern via plats 4 och 5 till slasken', async () => {
  const r = await provrundan('viktor','20002500','vanlig');
  assert.deepEqual(r.fel, []);
  const klipp = r.insamlingsklipp;
  assert.deepEqual(klipp.map(k => [k.plats, k.fore.iHanden, k.efter.iHanden]), [
    ['D',0,2], ['P4',2,4], ['P5',4,9], ['slask',9,0]
  ]);
  for (let i=1; i<klipp.length; i++) {
    assert.equal(klipp[i-1].tillRuta, klipp[i].franRuta);
    assert.deepEqual(klipp[i-1].efter, klipp[i].fore);
  }
  assert.deepEqual(klipp[1].efter.paFilten, ['P5.C1','P5.C2','P5.C3','P5.C4','P5.C5']);
  const slapp = klipp.at(-1)!.slappRuta!;
  assert.equal(r.rutor[slapp-1].iLadan,0);
  assert.equal(r.rutor[slapp].iLadan,9);
});

test('tidigt avslut spelar de rörelser som hör till situationen', async () => {
  const blackjack = await provrundan('viktor','22000200','dealer-blackjack');
  assert.deepEqual(blackjack.delar.map(d=>d.namn), ['Öppningsgiv','Vänd dealerns dolda kort','Samla till slasken','Tillbaka till vilan']);
  const tjocka = await provrundan('viktor','23000300','alla-tjocka');
  assert.ok(tjocka.delar.some(d=>d.namn==='Extrakort till plats 5'));
  assert.ok(!tjocka.delar.some(d=>d.namn==='Vänd dealerns dolda kort'));
  assert.deepEqual([blackjack.fel, tjocka.fel], [[], []]);
  const slut = tjocka.insamlingsklipp.at(-1)!;
  assert.deepEqual(slut.fore.ryggUppIHandbunten,['D.C2']);
  assert.deepEqual(slut.efter.ryggUppISlasken,['D.C2']);
  assert.throws(()=>rundval('20000000','vanlig'));
  assert.throws(()=>rundval('23000400','dealer-blackjack'));
  assert.throws(()=>rundval('32000200','alla-tjocka'));
});

test('sjunde kortet ligger kvar i samma läge från landning över vilan och syns sedan bland de 56 i bunten', async () => {
  const rundan = await provrundan('grund','77777777','vanlig');
  assert.deepEqual(rundan.fel, []);
  const steg = rundan.delar.flatMap(d => d.steg);
  const ankomst = steg.findIndex(s => s.fil === 'lyft-grund-bytet-p3c7-danilo');
  assert.ok(ankomst > 0);
  const giv = steg[ankomst], hem = steg[ankomst+1], nasta = steg[ankomst+2];
  assert.ok(giv.fore.sakert && giv.efter.sakert);
  assert.equal(giv.fore.iHanden, 1);
  assert.ok(!giv.fore.paFilten.includes('P3.C7'));
  assert.ok(giv.efter.paFilten.includes('P3.C7'));
  assert.equal(giv.efter.iHanden, 0);
  assert.deepEqual(hem.fore,giv.efter);
  assert.deepEqual(hem.efter,nasta.fore);
  assert.deepEqual(hem.efter,giv.efter);
  const vand = rundan.delar.find(d => d.namn === 'Vänd dealerns dolda kort')!.steg[0];
  assert.ok(vand.fore.sakert && vand.efter.sakert);
  assert.deepEqual(vand.fore.kortMedRyggUpp,['D.C2']);
  assert.ok(!vand.efter.kortMedRyggUpp?.includes('D.C2'));
  assert.deepEqual(vand.efter.paFilten,vand.fore.paFilten);
  const slask = rundan.insamlingsklipp.at(-1)!;
  assert.equal(slask.fore.kortIBuntenIHanden?.length,56);
  assert.deepEqual(slask.fore.kortIBuntenIHanden,slask.efter.kortIBuntenISlasken);
  assert.ok(slask.efter.kortIBuntenISlasken?.includes('P3.C7'));
  assert.deepEqual(steg.at(-1)!.efter,slask.efter);
});

test('en visad ruta som varken har kortet på den kända platsen eller i ett grepp får ingen fri skarv', async () => {
  const namn = 'lyft-grund-p1-danilo';
  const rorelse: Motion = JSON.parse(await readFile(new URL('../../dockan/rorelser/'+namn+'.json',import.meta.url),'utf8'));
  const f = sekvens([{namn,rorelse}]), i = f.frames.length-1, visad = structuredClone(f.frames[i]);
  visad.card.c[1] += 0.02;
  const lage = kortlageVid(f,i,visad);
  assert.equal(lage.sakert,false);
  assert.ok(!lage.sakert && lage.friVaxling === false);
});
