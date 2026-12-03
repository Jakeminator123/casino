// Skyddar: vilka klipp som hör till kortlagret och vad dess filer heter (filmen/kortlager.ts), kontraktet mot studions flik
// Spelet (studion/server/spel-routes.ts läser filerna bredvid klippets utskurna film). Påhittade rader, ingen disk.
//   node --test filmen/tester/kortlager.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {KORTLAGER, kortetI, kortlagerFiler} from '../kortlager.ts';

const bord = (...kort: string[]) => ({paFilten: kort, iHanden: 0, iSlasken: 0});

test('the card a clip lays face up or turns: named by the anchors, by the table for the dealer\'s later cards, and never the hole card', () => {
  assert.equal(kortetI({skrivs: 'GIV A2.3>A2M>A3P4C1', korten: 'i bilden'}), 'P4.C1');
  assert.equal(kortetI({skrivs: 'GIV A2M>A3P7C3>A2.3', korten: 'i bilden'}), 'P7.C3');
  assert.equal(kortetI({skrivs: 'GIV A2.3>A3DC1', korten: 'i bilden'}), 'D.C1');
  assert.equal(kortetI({skrivs: 'DEALERNS TUR A1>A1', korten: 'i bilden'}), 'vänd');
  assert.equal(kortetI({skrivs: 'GIV A2.3>A2.3', korten: 'i bilden', fore: bord('D.C1', 'D.C2'), efter: bord('D.C1', 'D.C2', 'D.C3')}), 'D.C3');
  assert.equal(kortetI({skrivs: 'GIV A2.3>A2.3', korten: 'i bilden', fore: bord('D.C1'), efter: bord('D.C1', 'D.C2')}), null, 'the hole card keeps the film\'s back');
  assert.equal(kortetI({skrivs: 'GIV A2.3>A2M', korten: 'i bilden'}), null, 'the card is still in the hand, back up');
  assert.equal(kortetI({skrivs: 'TILLBAKA A3P4C1>A2M', korten: 'i bilden'}), null);
  assert.equal(kortetI({skrivs: 'VILA A1>A1', korten: 'i bilden'}), null);
});

test('the card layer\'s files lie beside the clip\'s cut-out film, with the version in their names', () => {
  const f = kortlagerFiler('filmen/klipp/viktor-berg/plats4/insats--04-giv-kort-1.tom-slask-2.utan-liggande-kort-3.utskuren-4.webm');
  assert.deepEqual(f, {
    film: `filmen/klipp/viktor-berg/plats4/insats--04-giv-kort-1.tom-slask-2.utan-liggande-kort-3.kortlager-${KORTLAGER}.webm`,
    spar: `filmen/klipp/viktor-berg/plats4/insats--04-giv-kort-1.tom-slask-2.utan-liggande-kort-3.kortlager-${KORTLAGER}.kortspar.json`,
    in: 'filmen/klipp/viktor-berg/plats4/insats--04-giv-kort-1.tom-slask-2.utan-liggande-kort-3.mp4',
  });
});
