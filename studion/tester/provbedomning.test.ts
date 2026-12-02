import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewState} from '../sidor/lib/proof-areas.ts';

const proof = {id: 'grepp', takes: ['ny.mp4', 'byte.mp4'], files: ['fore.mp4', 'ny.mp4', 'byte.mp4'].map(name => ({name}))};
const note = (file: string | null, choice: 'bra' | 'inte-bra' | null) => ({proof: proof.id, file, choice});

test('Granska frågar efter varje utpekad film även om jämförelsen redan fått ett svar', () => {
  const notes = [note('fore.mp4', 'bra'), note(null, null)];
  assert.deepEqual(reviewState(proof, [], notes), {waiting: true, label: '2 av 2 att bedöma', next: 'ny.mp4', tone: 'waiting'});
  assert.equal(reviewState(proof, [], [...notes, note('ny.mp4', 'bra')]).next, 'byte.mp4');
  assert.equal(reviewState(proof, [], [note('ny.mp4', null), note('byte.mp4', 'bra')]).label, 'Du har lämnat återkoppling');
  assert.equal(reviewState(proof, [], [note('ny.mp4', 'inte-bra'), note('byte.mp4', 'bra')]).label, 'Behöver ändras');
  assert.equal(reviewState(proof, [], [note('ny.mp4', 'bra'), note('byte.mp4', 'bra')]).tone, 'done');
});

test('jämförelser, tomma prov och äldre prov hamnar rätt i granskningskön', () => {
  assert.equal(reviewState({...proof, takes: []}, [], []).waiting, false);
  assert.equal(reviewState({...proof, files: []}, [], []).waiting, false);
  assert.equal(reviewState({...proof, takes: ['saknas.mp4','ny.mp4']}, [], []).next, 'ny.mp4');
  const old = {...proof, takes: undefined};
  assert.equal(reviewState(old, [], []).waiting, true);
  assert.equal(reviewState(old, [], [note(null, null)]).label, 'Återkoppling finns');
  assert.equal(reviewState(proof, [{proof: proof.id, answer: null}], []).label, 'Väntar i Beslut');
});
