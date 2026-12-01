import test from 'node:test';
import assert from 'node:assert/strict';
import {chaptersOf} from '../sidor/lib/proofs.ts';

test('Granska söker i den valda filmens egna rutor och läser äldre prov med gemensamma kapitel', () => {
  const giv = {label:'Öppningsgiv',frame:0}, slask = {label:'Samla till slasken',frame:21};
  const prov = {chapters:[giv],chaptersByFile:{'giv.mp4':[giv],'slut.mp4':[slask]}};
  assert.deepEqual(chaptersOf(prov,22,'slut.mp4'), [slask]);
  assert.deepEqual(chaptersOf(prov,21,'slut.mp4'), []);
  assert.deepEqual(chaptersOf(prov,22,'annan.mp4'), []);
  assert.deepEqual(chaptersOf({chapters:[giv]},22,'giv.mp4'), [giv]);
});
