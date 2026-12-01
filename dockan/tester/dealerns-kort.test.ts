import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {LIVE} from '../../standarden/table-live.ts';
import {CARD, cross, type Vec3} from '../../standarden/space.ts';
import {dynansKontakt} from '../kropp/kortkontakt.ts';
import {bilden, ensam, type Motion} from '../editor/rorelse.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import type {Frame} from '../verktyg/lyft/smasaker.ts';
import type {Moment} from '../editor/dockval.ts';

const las = <T>(fil: string): T => JSON.parse(readFileSync(new URL('../rorelser/' + fil + '.json', import.meta.url), 'utf8'));

for (const docka of Object.keys(LIVE_DOLLS)) {
  test(docka + ' ger sina sju kort på rätt plats, med andra kortet dolt till vändningen', () => {
    const samling = las<{moment: Moment[]}>('samling-' + docka);
    const givar = samling.moment.filter(m => m.id === 'GIV-EGET');
    assert.deepEqual(givar.filter(m => m.kort === 1).map(m => m.kalla).sort(), ['danilo', 'frasse']);
    assert.deepEqual([...new Set(givar.map(m => m.kort))].sort(), [1, 2, 3, 4, 5, 6, 7]);
    for (const m of givar) {
      const {frames, rests} = las<{frames: Frame[]; rests: number}>(m.fil);
      const plats = 'D.C' + m.kort, kort = frames[rests].card, mal = LIVE.cards[plats].at;
      assert.equal(m.plats, plats);
      assert.ok(Math.hypot(kort.c[0] - mal[0], kort.c[2] - mal[2]) < 0.0011, m.fil + ' landning');
      assert.equal(Math.sign(kort.n[1]), m.kort === 2 ? -1 : 1);
      if (m.kort === 2) {
        assert.ok(frames.every(f => f.card.n[1] < 0), 'ryggen visas under hela given');
        for (const f of frames) assert.deepEqual(f.R, frames[0].R, 'vänstern ger ensam');
      }
    }
    const dolt = las<{frames: Frame[]}>(givar.find(m => m.kort === 2)!.fil).frames.at(-1)!.card;
    const vand = las<{frames: Frame[]}>(samling.moment.find(m => m.id === 'VAND-EGET')!.fil).frames;
    assert.ok(Math.hypot(vand[0].card.c[0] - dolt.c[0], vand[0].card.c[2] - dolt.c[2]) < 0.001);
    assert.ok(vand[0].card.n[1] < -0.999 && vand.at(-1)!.card.n[1] > 0.999);
  });

  test(docka + ' håller kvar kortet i vändningen även mellan filmrutorna', () => {
    const m = las<Motion>('lyft-' + docka + '-vand-eget'), foljd = ensam(m, 4);
    const {hand, topp, mot} = m.made?.kontakt ?? {hand: 'L', topp: 8, mot: 4};
    let uppratt = false;
    for (let i = 0; i <= (m.frameCount - 1) * 8; i++) {
      const {frame} = bilden(foljd, i / (m.fps * 8)), {card} = frame, p = frame[hand].p;
      const kort = {...card, c: card.c as Vec3, l: card.l as Vec3, n: card.n as Vec3};
      const halva = (Math.abs(kort.l[1]) * CARD.height + Math.abs(cross(kort.n, kort.l)[1]) * CARD.width) / 2;
      const toppen = kort.c[1] + halva, var_ = docka + ' ruta ' + i / 8;
      assert.ok(kort.c[1] - halva >= -0.001, var_ + ': kortet skär genom bordet');
      if (toppen < 0.002) continue;
      const motstod = dynansKontakt(kort, p[mot] as Vec3, mot), finger = dynansKontakt(kort, p[topp] as Vec3, topp);
      assert.ok(Math.min(motstod.gap, finger.gap) <= 0.0015, var_ + ': handen har släppt kortet i luften');
      if (halva <= 0.008) continue;
      assert.ok(motstod.sida * finger.sida < 0 && Math.max(motstod.gap, finger.gap) <= 0.0015, var_ + ': grepp på bägge sidor');
      if (Math.abs(kort.n[1]) < 0.1) uppratt = true;
    }
    assert.ok(uppratt, 'vändningen passerar högkant');
  });
}
