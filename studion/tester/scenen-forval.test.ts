// Skyddar: att Scenen visar hans sparade utseende när adressen väljer det (?forval=casino), och aldrig först ett annat.
// Hans egna utseenden är kända först när serverns lista har kommit; förr byggde ramen grundutseendet tills dess och bytte
// sedan (studion/sidor/components/scene-editor/presetApi.ts lookPage).
import test from 'node:test';
import assert from 'node:assert/strict';
import {lookPage, shipped, type Preset} from '../sidor/components/scene-editor/presetApi.ts';

const hans: Preset = {schemaVersion: 1, name: 'casino', label: 'Casino', about: '', state: {room: 'panorama', blur: 3}, updatedAt: '2026-11-30T10:00:00.000Z', shipped: false, revision: 'r1'};

test('a look of his own named in the address waits for the list instead of showing another first', () => {
  assert.equal(lookPage('casino', shipped(), false), null, 'before the answer: no page in the frame');
  const page = lookPage('casino', [...shipped(), hans], true);
  assert.match(page ?? '', /^\/scenen\/\?/); assert.match(page ?? '', /blur=3/);
});

test('a look that ships is shown at once, and one that is not there after the answer is the bare page', () => {
  const base = shipped()[0];
  assert.equal(lookPage(base.name, shipped(), false), lookPage(base.name, shipped(), true));
  assert.notEqual(lookPage(base.name, shipped(), false), null);
  assert.equal(lookPage('finns-inte', shipped(), true), '/scenen/');
});
