// The control pad's way between two anchors pressed in turn (kontrollplatta.ts mellanAnkare): keyed in card by card, a path
// goes over the shoe and the change of hands as the dealer does, and a gap is said where it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mellanAnkare} from '../kontrollplatta.ts';

const graf = (klipp: string[][]) => { const v = new Map<string, Set<string>>(); for (const k of klipp) k.forEach((a, i) => { const b = k[i + 1]; if (b) v.set(a, (v.get(a) ?? new Set()).add(b)); }); return v; };

test('from one card to the next the pad goes the way the clips go, the fewest clips first', () => {
  const v = graf([['A1', 'A2.3'], ['A2.3', 'A2M', 'A3P7C1'], ['A3P7C1', 'A2.3'], ['A2.3', 'A2M', 'A3P6C2'], ['A3P7C1', 'A1']]);
  assert.deepEqual(mellanAnkare(v, 'A3P7C1', 'A3P6C2'), ['A2.3', 'A2M']);
  assert.deepEqual(mellanAnkare(v, 'A1', 'A3P7C1'), ['A2.3', 'A2M']);
  assert.deepEqual(mellanAnkare(v, 'A3P7C1', 'A1'), [], 'a clip goes there in one step');
  assert.deepEqual(mellanAnkare(v, 'A2.3', 'A2M'), []);
});

test('where the hand has no clip home to the shoe the way goes round by the rest, if clips go there', () => {
  const v = graf([['A1', 'A2.3'], ['A2.3', 'A2M', 'A3P7C1'], ['A2.3', 'A2M', 'A3P6C2'], ['A3P7C1', 'A1']]);
  assert.deepEqual(mellanAnkare(v, 'A3P7C1', 'A3P6C2'), ['A1', 'A2.3', 'A2M']);
});

test('with no clip way at all a card is reached over the shoe and the change of hands, so that the gap is said where it is', () => {
  const v = graf([['A2.3', 'A2M', 'A3P6C2']]);
  assert.deepEqual(mellanAnkare(v, 'A3P7C1', 'A3P6C2'), ['A2.3', 'A2M']);
  assert.deepEqual(mellanAnkare(v, 'A3P7C1', 'A3DC1'), ['A2.3'], 'the card to the dealer goes straight from the shoe, as the schema writes it');
  assert.deepEqual(mellanAnkare(v, 'A2.3', 'A3DC2'), []);
  assert.deepEqual(mellanAnkare(new Map(), 'A2.3', 'A3P1C1'), ['A2M']);
  assert.deepEqual(mellanAnkare(new Map(), 'A3P1C1', 'A1'), [], 'another anchor than a card is put straight after');
});

test('the way never deals a card nobody pressed, and goes on through the places the cards are taken up from only once they are being taken up', () => {
  const v = graf([['A3P4C1', 'A2M', 'A3P4C3'], ['A3P4C3', 'A1'], ['A1', 'A4D'], ['A4D', 'A4P1', 'A4P2', 'A1S'], ['A1S', 'A1']]);
  assert.deepEqual(mellanAnkare(v, 'A3P4C1', 'A1'), [], 'not by way of card 3');
  assert.deepEqual(mellanAnkare(v, 'A4D', 'A1'), ['A4P1', 'A4P2', 'A1S']);
  assert.deepEqual(mellanAnkare(v, 'A1', 'A1S'), [], 'not by way of the cards taken up');
});
