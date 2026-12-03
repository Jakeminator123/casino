import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {sekvens} from '../../dockan/editor/rorelse.ts';
import {provrundan} from '../../studion/server/rundprov.ts';
import {filmstycken} from '../rundfilm.ts';

test('personfilmens klipp delar samma viloruta i hela den spelade rundan', async () => {
  for (const antal of ['22000000','23000400','22222222']) {
    const r = await provrundan('viktor', antal, 'vanlig');
    assert.deepEqual(r.fel, []);
    const s = filmstycken(r);
    assert.equal(s[0].fran, 0);
    assert.equal(s.at(-1)?.till, Math.round(r.sekunder * r.fps));
    for (const [i, del] of s.entries()) {
      assert.ok(del.sekunder >= 3 && del.sekunder <= 30);
      assert.equal(del.stillaEfter + del.rutor, del.sekunder * r.fps);
      if (i) {
        assert.equal(del.fran, s[i-1].till);
        assert.equal(del.franAnkare, s[i-1].tillAnkare);
        assert.deepEqual(del.fore, s[i-1].efter);
      }
    }
    if (antal === '22000000') assert.equal(s.length, 1);
    if (antal === '23000400') assert.equal(s[0].tillAnkare, 'A1');
    if (antal === '22222222') {
      const vidSkon = s.find(k => k.tillAnkare === 'A2.3')!;
      assert.ok(vidSkon);
      assert.equal(vidSkon.efter.sakert && vidSkon.efter.iHanden, 0);
      assert.equal(vidSkon.efter.sakert && vidSkon.efter.paFilten.length, 8);
    }
  }
});

test('en verklig lucka längre än 30 s mellan viloställningarna visas med sina två tider', async () => {
  const org = await provrundan('viktor', '22000000', 'vanlig');
  const del = structuredClone(org.delar[0]), steg = structuredClone(del.steg[0]);
  del.steg = [{...steg, fran:'A1', till:'A1S', slut:30.2}, {...steg, fran:'A1S', till:'A1', slut:32}];
  assert.throws(() => filmstycken({fps:30, sekunder:32, delar:[del]}), /A1 vid 0.00 s och A1S vid 30.20 s/);
});

test('en sekvens med okänt kortläge vid vilan kan bara klippas vid en annan verifierad gräns', async () => {
  const rundan = await provrundan('viktor', '22000000', 'vanlig');
  const del = structuredClone(rundan.delar[0]), mall = del.steg[0];
  const vila = (slut: number) => ({...mall, till:'A1', slut});
  del.steg = [vila(12), {...vila(24), efter:{sakert:false, friVaxling:false, orsak:'Kortet saknas'}}, vila(36)];
  const klipp = filmstycken({fps:30, sekunder:36, delar:[del]});
  assert.deepEqual(klipp.map(k=>[k.fran,k.till]), [[0,360],[360,1080]]);
  del.steg[0].till = 'A1V';
  assert.equal(filmstycken({fps:30, sekunder:36, delar:[del]})[0].tillAnkare, 'A1V');
});

test('en ny Viktorfilm till P4 och P6 går direkt hem från sista platsen på samma ruta som editorn', () => {
  const repo = path.resolve(import.meta.dirname, '../..');
  const kod = [
    'import contextlib,io,json,runpy,sys',
    "sys.argv=['ny_dealer.py','viktor-berg','--ankarklipp','--en-film','--fran-vilan','--plats','4,6','--lage']",
    "with contextlib.redirect_stdout(io.StringIO()): ns=runpy.run_path('personen/ny_dealer.py',run_name='__main__')",
    "r=ns['sekvensens_rorelse']()",
    "print(json.dumps([r['sekvens']['rorelser'],r['frameCount'],ns['stegen'](r)[-1][:3]]))",
  ].join('\n');
  const r = spawnSync('python', ['-X','utf8','-I','-c',kod], {cwd:repo, encoding:'utf8'});
  assert.equal(r.status, 0, r.stderr);
  const [namn, antal, hem] = JSON.parse(r.stdout) as [string[], number, [string, [string,number], string]];
  assert.equal(namn.at(-1), 'lyft-viktor-hem-till-vilan-p6-danilo');
  const foljd = sekvens(namn.map(n => ({namn:n, rorelse:JSON.parse(readFileSync(path.join(repo,'dockan/rorelser',n+'.json'),'utf8'))})));
  assert.equal(antal, foljd.frames.length);
  assert.deepEqual(hem, ['platsen-till-vilan', ['A3P6C1', Math.round(foljd.delar.at(-1)!.fran * foljd.fps)], 'A1 med kortet']);
});
