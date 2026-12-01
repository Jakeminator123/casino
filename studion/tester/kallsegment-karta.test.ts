import test from 'node:test';
import assert from 'node:assert/strict';
import {filmtid, filtreraKallsegment, oppnaKallsegment, type Kallsegment} from '../sidor/lib/kallsegment.ts';
import {medLivsval, verkstadensAdress} from '../sidor/lib/workshops.ts';

const f = {kalla: '', hand: '', kat: '', text: '', spelbara: false, sort: 'tid'};
const peka: Kallsegment = {id: 'A-H-66', kalla: 'danilo', hand: 'H', kat: 'PEKA', franSekund: 159.783, tillSekund: 161.017, saker: 'hog', syns: 1, spelbar: true, plats: 4};
const väntan: Kallsegment = {...peka, id: 'B-V-1', kalla: 'frasse', hand: 'V', kat: 'VANTA', franSekund: 500.017, tillSekund: 501.083, syns: 0.95, spelbar: false, orsak: 'Mätningen saknas', plats: null, kort: null};

test('sökning, källa, hand och kategori väljer samma segment i studion och editorn', () => {
  assert.deepEqual(filtreraKallsegment([väntan, peka], {...f, kalla:'danilo', hand:'H', kat:'PEKA', text:'höger plats 4'}), [peka]);
  assert.deepEqual(filtreraKallsegment([väntan, peka], {...f, text:'a-h-66'}), [peka]);
  assert.deepEqual(filtreraKallsegment([väntan, peka], {...f, hand:'huvud'}), []);
  assert.deepEqual(filtreraKallsegment([väntan, peka], {...f, spelbara:true}), [peka]);
  assert.deepEqual(filtreraKallsegment([väntan, peka], f), [peka, väntan]);
  assert.deepEqual(filtreraKallsegment([väntan, peka], {...f, sort:'kalla'}), [peka, väntan]);
  assert.equal(oppnaKallsegment(väntan), null);
  const studio = new URL(medLivsval(oppnaKallsegment(peka)!, 'av'), 'http://127.0.0.1');
  const editor = new URL(verkstadensAdress('http://127.0.0.1:4320/dockan/editor/', studio.searchParams));
  assert.deepEqual(Object.fromEntries(editor.searchParams), {docka:'grund', kallsegment:'A-H-66', liv:'av'});
});

test('segmentets båda filmtider har kvar precisionen till en tusendels sekund', () => {
  assert.equal(filmtid(59.9998), '1:00,000');
  assert.equal(filmtid(peka.franSekund), '2:39,783');
  assert.equal(filmtid(peka.tillSekund), '2:41,017');
});
