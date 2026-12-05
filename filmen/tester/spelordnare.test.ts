// Skyddar: spelets ordnare för film (filmen/spelordnare.ts), kontraktet mellan spelmotorn (spelmotorn/), rörelseschemat
// (dockan/rorelsekatalog.json) och vägväljaren (filmen/vagvaljare.ts): att varje steg ordnaren skriver står i schemat, att
// stegen hänger ihop från ankaret där dealern står till det där spelet väntar, att ropen blir rätt ur motorns händelser, och
// att klipp med samma ankare hålls isär (VILA A1>A1 mot DEALERNS TUR A1>A1, dealerns kort 2–7), och att stegen spelet kan be
// om (spelstegAv, som setet filmar och Kartan färgar efter) är just de som hela rundor genom motorn går. Schemat läses ur repot;
// rundorna spelas med motorn på fröade skor, så samma körning ger samma rundor. Ingen media.
//   node --test filmen/tester/spelordnare.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {lasKatalog, skrivsFel} from '../../lagret/filmregister.ts';
import {valjVag, type VagKlipp} from '../vagvaljare.ts';
import {finnsI, kravFor, ordnare, ropAv, spelstegAv, vilarI, type Handelse} from '../spelordnare.ts';
import {createSession, type Snapshot} from '../../spelmotorn/session.ts';

const katalog = await lasKatalog(), {ordna, nyckel} = ordnare(katalog);
const giv = (plats: number | 'D', kort: number, hand = 0): Handelse => ({type: 'deal', to: plats === 'D' ? 'dealer' : 'seat', seat: plats === 'D' ? null : plats, hand, cardIndex: kort - 1});
const rad = (id: string, skrivs: string, mer: Partial<VagKlipp> = {}): VagKlipp => ({slag: 'klipp', id, skrivs, korten: 'lager', original: 'o', rutor: [0, 10], fps: 24, aktuell: true, utskuren: true, ...mer});

test('the calls: a card is GIV with its place and number, the turn DEALERNS TUR, a turn SPELARENS TUR, the settlement AVSLUT per place', () => {
  const rop = ropAv([{type: 'speak', line: 'goodluck'}, giv(4, 1), giv('D', 1), giv(4, 2), giv('D', 2), {type: 'turn', seat: 4}]);
  assert.deepEqual(rop.map(r => [r.skrivs, r.kort]), [['GIV P4', 1], ['GIV D', 1], ['GIV P4', 2], ['GIV D', 2], ['SPELARENS TUR P4', null]], 'what the dealer says is no call');
  assert.deepEqual(ropAv([{type: 'reveal'}, {type: 'settle', hands: [{seat: 6, outcome: 'win'}, {seat: 2, outcome: 'lose'}, {seat: 4, outcome: 'push'}, {seat: 1, outcome: 'blackjack'}]}]).map(r => r.skrivs),
    ['DEALERNS TUR', 'AVSLUT P1 ut', 'AVSLUT P2 in', 'AVSLUT P6 ut'], 'place 1 first; a push moves no chips');
  assert.deepEqual(ropAv([], true).map(r => r.skrivs), ['AVSLUT', 'INSATSER']);
  assert.match(ropAv([giv(3, 1, 1)])[0].hinder ?? '', /Delning/, 'a second hand at a place has no card place in the schema');
  assert.match(ropAv([giv(3, 8)])[0].hinder ?? '', /sju kort/);
});

test('the opening deal: from the bets to the shoe, card by card through the change of hands, and to the wait', () => {
  const o = ordna(ropAv([giv(4, 1), giv(6, 1), giv('D', 1), giv(4, 2), giv(6, 2), giv('D', 2), {type: 'turn', seat: 4}]), 'A1S', 'A1V');
  assert.deepEqual(o.saknas, []);
  assert.deepEqual(o.steg.map(s => s.skrivs), [
    'INSATSER A1S>A2.3', 'GIV A2.3>A2M', 'GIV A2M>A3P4C1', 'TILLBAKA A3P4C1>A2M', 'GIV A2M>A3P6C1', 'TILLBAKA A3P6C1>A2.3', 'GIV A2.3>A3DC1', 'TILLBAKA A3DC1>A2.3',
    'GIV A2.3>A2M', 'GIV A2M>A3P4C2', 'TILLBAKA A3P4C2>A2M', 'GIV A2M>A3P6C2', 'TILLBAKA A3P6C2>A2.3', 'GIV A2.3>A2.3', 'REDO A2.3>A1V', 'SPELARENS TUR P4 A1V>A1V']);
  assert.equal(o.steg.find(s => s.skrivs === 'GIV A2.3>A2.3')!.lagger, 'D.C2', 'the hole card is the dealer\'s second card, written from the shoe and back');
  assert.deepEqual(o.ankare, ['A1S', ...o.steg.map(s => s.ankare[1])]);
  assert.equal(o.slinga.skrivs, 'VILA A1V>A1V');
});

test('a path is chosen over the steps there are clips for', () => {
  // Without a clip from the dealer's first card to the shoe, but with one home to the rest and one from the rest to the shoe.
  const finns = finnsI([{skrivs: 'TILLBAKA A3DC1>A1'}, {skrivs: 'REDO A1>A2.3'}, {skrivs: 'GIV A2.3>A2M>A3P4C2'}, {skrivs: 'GIV A2.3>A3DC1'}]);
  const o = ordna(ropAv([giv('D', 1), giv(4, 2)]), 'A2.3', 'A1V', finns);
  assert.deepEqual(o.steg.slice(0, 4).map(s => s.skrivs), ['GIV A2.3>A3DC1', 'TILLBAKA A3DC1>A1', 'REDO A1>A2.3', 'GIV A2.3>A2M']);
  assert.deepEqual(ordna(ropAv([giv('D', 1), giv(4, 2)]), 'A2.3', 'A1V').steg.slice(0, 3).map(s => s.skrivs), ['GIV A2.3>A3DC1', 'TILLBAKA A3DC1>A2.3', 'GIV A2.3>A2M'], 'with every step counted alike: the shortest');
});

test('whole rounds through the engine: every step is written as the schema writes it, the steps join from anchor to anchor, and each is one the game is counted to ask for', () => {
  let steg = 0, rundor = 0;
  const spelets = spelstegAv(katalog), kanda = new Set(spelets.map(x => x.nyckel)), gangna = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const s = createSession({shoe: {mode: 'seeded', seed: `ordnare-${i}`}, balance: 100000});
    // (dealern står i vilan när bordet öppnas, som i spelet: studion/server/spel-routes.ts)
    let snap: Snapshot = s.state(), star = 'A1', n = 0;
    const kor = (kommando: Record<string, unknown>) => {
      snap = s.command({...kommando, requestId: `t${i}-${n++}`, expectedVersion: snap.ver});
      const samla = kommando.op === 'collect', vilar = vilarI(samla ? null : snap.view.round?.phase ?? null);
      const o = ordna(ropAv(snap.events as Handelse[], samla), star, vilar);
      assert.deepEqual(o.saknas, [], `round ${i}: the schema has a path for every call`);
      let har = star;
      for (const st of o.steg) {
        assert.equal(st.ankare[0], har, `round ${i}: ${st.skrivs} starts where the step before ended`);
        assert.equal(skrivsFel(st.skrivs, null, katalog), null, `round ${i}: ${st.skrivs}`);
        assert.ok(kanda.has(nyckel(st)), `round ${i}: ${st.skrivs} (${nyckel(st)}) is a step the game is counted to ask for`);
        gangna.add(nyckel(st));
        har = st.ankare[1]; steg++;
      }
      assert.equal(har, vilar, `round ${i}: the dealer ends where the game waits`);
      assert.ok(kanda.has(nyckel(o.slinga)), `round ${i}: the loop ${o.slinga.skrivs} is counted too`);
      gangna.add(nyckel(o.slinga));
      star = har;
    };
    kor({op: 'start', bets: [1, 2, 3, 4, 5, 6, 7].filter(p => (i + p) % 3 !== 0).map(seat => ({seat, main: 10}))});
    for (let vakt = 0; vakt < 80 && snap.view.round && snap.view.round.phase !== 'settled'; vakt++) {
      const r = snap.view.round;
      if (r.phase === 'insurance') { kor({op: 'insurance', roundId: snap.view.roundId, take: false}); continue; }
      const hand = r.hands[r.active];
      kor({op: 'act', seat: hand.seat, handIndex: hand.handIndex, action: hand.total < 15 ? 'hit' : 'stand', roundId: snap.view.roundId, turnSeq: snap.view.turnSeq});
    }
    kor({op: 'collect', roundId: snap.view.roundId});
    assert.equal(star, 'A1', 'between the rounds the dealer rests in A1, where the variants of the rest are'); rundor++;
  }
  assert.equal(rundor, 40);
  assert.ok(steg > 800, `${steg} steps`);
  // (det räknade är inte heller mer än spelet går: av stegen utan plats och kort går rundorna vartenda ett som krävs)
  const allmanna = spelets.filter(x => x.kravs && !/P[1-7]|C[3-7]/.test(x.nyckel)).map(x => x.nyckel);
  assert.deepEqual(allmanna.filter(x => !gangna.has(x)), [], 'every general step that is counted as required is walked by some round');
  assert.deepEqual([spelets.filter(x => x.kravs).length, spelets.filter(x => !x.kravs).length], [149, 35]);
});

test('clips with the same anchors are told apart by what the step is: the rest, the turn, the chips, and the dealer\'s cards', () => {
  const rader = [
    rad('vila', 'VILA A1>A1'), rad('vand', 'DEALERNS TUR A1>A1'), rad('ut4', 'AVSLUT P4 ut A1>A1'), rad('in4', 'AVSLUT P4 in A1>A1'), rad('ut5', 'AVSLUT P5 ut A1>A1'),
    rad('skon', 'REDO A1>A2.3'), rad('hem', 'REDO A2.3>A1'), rad('redo', 'REDO A2.3>A2.3'),
    rad('d3', 'GIV A2.3>A2.3', {korten: 'i bilden', fore: {paFilten: ['D.C1', 'D.C2'], iHanden: 0, iSlasken: 0}, efter: {paFilten: ['D.C1', 'D.C2', 'D.C3'], iHanden: 0, iSlasken: 0}}),
    rad('d4', 'GIV A2.3>A2.3', {korten: 'i bilden', fore: {paFilten: ['D.C1', 'D.C2', 'D.C3'], iHanden: 0, iSlasken: 0}, efter: {paFilten: ['D.C1', 'D.C2', 'D.C3', 'D.C4'], iHanden: 0, iSlasken: 0}}),
  ];
  const o = ordna(ropAv([{type: 'reveal'}, giv('D', 3), giv('D', 4), {type: 'settle', hands: [{seat: 4, outcome: 'win'}]}]), 'A1', 'A1');
  assert.deepEqual(o.steg.map(s => s.skrivs), ['DEALERNS TUR A1>A1', 'REDO A1>A2.3', 'GIV A2.3>A2.3', 'GIV A2.3>A2.3', 'REDO A2.3>A1', 'AVSLUT P4 ut A1>A1']);
  const v = valjVag(o.ankare, rader, {krav: kravFor(o.steg, katalog.stadier)});
  assert.deepEqual(v.delar.map(d => d.klipp?.id ?? null), ['vand', 'skon', 'd3', 'd4', 'hem', 'ut4']);
  // Without the rule the anchors alone cannot tell them apart: any A1>A1 clip would do for the turn.
  assert.notDeepEqual(valjVag(o.ankare, rader).delar.map(d => d.klipp?.id ?? null), ['vand', 'skon', 'd3', 'd4', 'hem', 'ut4']);
  // A dealer card no clip lays is a gap, not another card's clip.
  const o5 = ordna(ropAv([giv('D', 5)]), 'A2.3', 'A1');
  assert.equal(valjVag(o5.ankare, rader, {krav: kravFor(o5.steg, katalog.stadier)}).delar[0].klipp, null);
});
