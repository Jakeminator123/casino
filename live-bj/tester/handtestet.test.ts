// Handtestet i live-bj/data/rorelser.json (live-bj/verktyg/rorelser.py): vilken hand som lade varje kort ur skon.
//   node --test live-bj/tester/handtestet.test.ts
// Det som ska bestå: handen avgörs av kortet (handen vid kortet när det lägger sig), inte av hur handrörelserna råkade
// klippas. Före 2026-11-30 räknades högern bara om den gick till en spelarplats och inte kom från en: varje kort till
// dealern och varje kort där högern kom rakt från kortet före blev "vänstern ensam" (12 av 28 givar till en plats hos
// Danilo, 27 av 50 hos Frasse, och alla 28 kort till dealern), och lyft.py fick inga kort till dealern att lyfta.
// Läser bara talen i Git (rorelser.json, segment.json, lyft/), aldrig filmen eller måtten per ruta.
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';

const DATA = new URL('../data/', import.meta.url);
const las = (fil: string) => JSON.parse(readFileSync(new URL(fil, DATA), 'utf8'));
type Kort = {out_of_the_mouth: number; lies_still: number};
type Bit = {kind: string; to?: string; hands?: string; hands_from?: string; from: number; to_t: number; clean: boolean; card?: Kort | null;
  grips_from_the_card_m?: {L: number | null; R: number | null} | null; right_straight_from_the_card_before?: boolean; right_straight_on_to_the_next_card?: boolean;
  parts?: {right_home_s: number | null; lay_s: number | null}};
type Kalla = {pieces: Bit[]; kinds: Record<string, {count: number; by?: Record<string, number>; by_told_by?: Record<string, number>; right_straight_from_the_card_before?: number}>};
const R = las('rorelser.json').styles as Record<string, Kalla>;
const HOGERN = 'left pulls, right lays', VANSTERN = 'left alone';
const korten = (k: string) => R[k].pieces.filter(p => p.kind === 'card from the shoe');
/** Kortet ur skon vars stycke täcker sekunden `t` och går till `till`. */
const kortet = (k: string, t: number, till: string) => korten(k).find(p => p.from <= t && t <= p.to_t && p.to === till);

test('rorelser.json: each card out of the shoe says which hand laid it and how that was told', () => {
  for (const k of ['danilo', 'frasse']) {
    for (const p of korten(k)) {
      assert.ok(p.hands === HOGERN || p.hands === VANSTERN, `${k} ${p.from}: hands ${p.hands}`);
      assert.ok(p.hands_from === 'the card' || p.hands_from === 'the hands', `${k} ${p.from}: hands_from ${p.hands_from}`);
      // (kortets ord finns bara där kortet sågs, och då står också hur nära greppen kom)
      if (p.hands_from === 'the card') assert.ok(p.card && p.grips_from_the_card_m, `${k} ${p.from}: sagt av kortet utan kort`);
      if (p.to === 'himself') assert.equal(p.hands_from, 'the card', `${k} ${p.from}: ett kort till dealern syns bara på kortet`);
    }
    // (sammanställningen är styckenas egen)
    for (const [slag, till] of [['card from the shoe to a seat', /^seat \d$/], ['card from the shoe to himself', /^himself$/]] as const) {
      const bitar = korten(k).filter(p => till.test(p.to ?? '')), kind = R[k].kinds[slag];
      const raknat = (nyckel: (p: Bit) => string | undefined) => { const n: Record<string, number> = {}; for (const p of bitar) { const v = nyckel(p); if (v) n[v] = (n[v] ?? 0) + 1; } return n; };
      assert.deepEqual(kind.by, raknat(p => p.hands), `${k} ${slag}: by`);
      assert.deepEqual(kind.by_told_by, raknat(p => p.hands_from), `${k} ${slag}: by_told_by`);
      assert.equal(kind.right_straight_from_the_card_before, bitar.filter(p => p.right_straight_from_the_card_before).length, `${k} ${slag}: kedjorna`);
    }
  }
});

test('the right hand lays the cards to the seats, also when it comes straight from the card before', () => {
  // (tekniken i filmen: vänstern drar, högern lägger; vänstern ger ensam bara till platserna närmast skon, några gånger)
  for (const [k, hogst] of [['danilo', 2], ['frasse', 6]] as const) {
    const tillPlats = korten(k).filter(p => /^seat \d$/.test(p.to ?? '')), ensam = tillPlats.filter(p => p.hands === VANSTERN);
    assert.ok(tillPlats.length >= 25, `${k}: ${tillPlats.length} kort till en plats`);
    assert.ok(ensam.length <= hogst, `${k}: ${ensam.length} kort till en plats av vänstern ensam (${ensam.map(p => `${p.from} ${p.to}`).join(', ')})`);
    for (const p of ensam) assert.ok(['seat 1', 'seat 2', 'seat 3'].includes(p.to!), `${k} ${p.from}: vänstern ensam till ${p.to}, långt från skon`);
    // (kedjorna: högern rakt från kortet före är fortfarande högern som lägger)
    const kedjor = tillPlats.filter(p => p.right_straight_from_the_card_before);
    assert.ok(kedjor.length >= 5, `${k}: ${kedjor.length} kort där högern kom rakt från kortet före`);
    for (const p of kedjor) assert.equal(p.hands, HOGERN, `${k} ${p.from}: en kedja lagd av ${p.hands}`);
  }
});

test('the dealer\'s own cards: the first, face up, is laid by the right hand, the hidden one by the left hand alone', () => {
  // (tiderna är README:s, ur utredningen av korten 2026-11-30; README, "Dealerns egna kort")
  const forsta = kortet('danilo', 67.9, 'himself');
  assert.ok(forsta, 'Danilos första kort 67,2–68,3 s');
  assert.equal(forsta.hands, HOGERN); assert.equal(forsta.right_straight_from_the_card_before, true, 'högern kom rakt från kortet till plats 4');
  for (const [k, t] of [['danilo', 70.2], ['frasse', 575.6], ['frasse', 755.3], ['frasse', 953.4]] as const) {
    const dolt = kortet(k, t, 'himself');
    assert.ok(dolt, `${k}: det dolda kortet vid ${t} s`); assert.equal(dolt.hands, VANSTERN, `${k} ${dolt.from}: det dolda kortet`);
    // (båda händerna ligger inom räckhåll där: därför räcker inte "närmaste handen")
    assert.ok(dolt.grips_from_the_card_m!.L! <= 0.16 && dolt.grips_from_the_card_m!.R! <= 0.16, `${k} ${dolt.from}: greppen ${JSON.stringify(dolt.grips_from_the_card_m)}`);
  }
  for (const k of ['danilo', 'frasse']) {
    const egna = korten(k).filter(p => p.to === 'himself'), hogern = egna.filter(p => p.hands === HOGERN && p.clean);
    assert.ok(hogern.length >= 5, `${k}: ${hogern.length} rena kort till dealern lagda av högern, att lyfta ur`);
    assert.ok(egna.some(p => p.hands === VANSTERN), `${k}: inget dolt kort`);
  }
});

test('a chain is said from both ends: the card the right hand goes straight on from, and the card it comes straight to', () => {
  for (const k of ['danilo', 'frasse']) {
    const alla = korten(k), fran = alla.filter(p => p.right_straight_on_to_the_next_card), till = alla.filter(p => p.right_straight_from_the_card_before);
    // (varje kort som högern kommer rakt till har ett kort före som den gick rakt vidare från; två kan dela samma kort före)
    assert.ok(fran.length >= 1 && fran.length <= till.length, `${k}: ${fran.length} kort som högern går vidare från, ${till.length} som den kommer rakt till`);
    for (const p of till) assert.equal(p.hands, HOGERN, `${k} ${p.from}`);
    for (const p of till) assert.ok(fran.some(q => q.from < p.from && p.from - q.from < 4), `${k} ${p.from}: inget kort strax före`);
  }
});

test('segment.json and rorelser.json name the same hand for the cards to the seats', () => {
  type Stycke = {kat: string; plats?: number | string | null; kortet_ligger_s?: number};
  const seg = las('segment.json'), nyckel = (dealer: string) => Object.keys(seg.dealrar).find(d => seg.dealrar[d].dealer === dealer)!;
  for (const k of ['danilo', 'frasse']) {
    const lagt = new Map<number, string>();
    for (const [hand, ord] of [['hoger', HOGERN], ['vanster', VANSTERN]] as const)
      for (const s of seg.stycken[nyckel(k)][hand] as Stycke[]) if (s.kat === 'GIV' && typeof s.kortet_ligger_s === 'number') lagt.set(Math.round(s.kortet_ligger_s * 100), ord);
    let lika = 0, olika = 0;
    for (const p of korten(k)) {
      if (!/^seat \d$/.test(p.to ?? '') || !p.card || p.hands_from !== 'the card') continue;
      const s = lagt.get(Math.round(p.card.lies_still * 100)); if (!s) continue;
      if (s === p.hands) lika++; else olika++;
    }
    assert.ok(lika >= 20 && olika <= 2, `${k}: samma hand för ${lika} kort, olika för ${olika}`);
  }
});

test('the lifts beside the doll\'s own (lyft/fler) say their kind, their source and where the hands are', () => {
  const dir = new URL('lyft/fler/', DATA);
  if (!existsSync(dir)) return;
  const LAGEN = /^[HV](?:0|1S?|2M?|2\.3|3D|3P[1-7]|4)$/, ANKARE = ['A1', 'A1S', 'A1V', 'A2.3', null];
  type Stand = {ankare: string | null; lagen: {hoger: string | null; vanster: string | null}};
  const stand = (s: Stand, vad: string) => { assert.ok(ANKARE.includes(s.ankare), `${vad}: ankaret ${s.ankare}`); for (const l of [s.lagen.hoger, s.lagen.vanster]) assert.ok(l === null || LAGEN.test(l), `${vad}: läget ${l}`); };
  for (const fil of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const l = las(`lyft/fler/${fil}`);
    assert.ok(['danilo', 'frasse'].includes(l.dealer) && fil.startsWith(`${l.dealer}-`), `${fil}: källan ${l.dealer}`);
    assert.equal(l.frames.length, l.frameCount, fil);
    assert.ok(l.film_seconds[0] === l.frames[0].t && l.film_seconds[1] === l.frames.at(-1).t, `${fil}: filmens sekunder`);
    assert.ok(l.dealer === 'danilo' ? l.film_seconds[1] < 474 : l.film_seconds[0] > 500, `${fil}: källans del av filmen`);
    if (l.kind === 'waiting') {
      const m = /^[a-z]+-stilla-(a1|a1s|a1v|a23)-\d\.json$/.exec(fil);
      assert.ok(m, `${fil}: en väntans namn`); assert.equal(l.ankare.toLowerCase().replace('.', ''), m[1], `${fil}: ankaret i namnet`);
      stand(l, fil); assert.ok(l.ankare, `${fil}: en väntan ligger i ett ankare`);
      for (const f of l.frames) assert.equal(f.card, null, fil);
    } else if (l.kind === 'window') {
      stand(l.fran, `${fil} fran`); stand(l.till, `${fil} till`);
      for (const f of l.frames) assert.equal(f.card, null, fil);
      // (ett fönster säger om kortspåret såg ett kort komma, försvinna eller flyttas: händerna styckas utan att se korten,
      // och stycket 157,98–159,02 som segment.json kallar HEM och ANNAT är ett kort till plats 4)
      assert.ok(l.kort === null || ['kom', 'forsvann', 'flyttades'].every(k => Array.isArray(l.kort[k])), `${fil}: fältet kort`);
      for (const h of ['hoger', 'vanster']) assert.ok(l.handleder_gar[h].langst_m >= l.handleder_gar[h].slutar_m - 1e-9, `${fil}: handleder_gar ${h}`);
      // (en variant i vilan börjar och slutar med händerna i ett viloläge och inget kort kommer under tiden)
      if (/-vila-\d\.json$/.test(fil)) {
        assert.ok(l.fran.ankare && l.till.ankare, `${fil}: börjar i ${l.fran.ankare}, slutar i ${l.till.ankare}`);
        assert.deepEqual(l.kort?.kom ?? [], [], `${fil}: ett kort kom under tiden`);
        assert.ok(l.film_seconds[1] - l.film_seconds[0] <= 2.6, `${fil}: ${l.film_seconds[1] - l.film_seconds[0]} s`);
      }
    } else {
      assert.match(fil, /^[a-z]+-dealern-kort-1\.json$/); assert.equal(l.to, 'himself', fil); assert.equal(l.hands, HOGERN, fil);
      assert.equal(l.landed.card, 1, `${fil}: landar på dealerns första kortplats`);
      assert.ok(l.leavesShoe < l.rests && l.rests < l.frameCount, `${fil}: kortet ur skon före det ligger`);
      stand(l.fran, `${fil} fran`); stand(l.till, `${fil} till`);
    }
  }
});
