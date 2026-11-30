// Skyddar: kontraktet för dockans editor (dockan/editor/dockval.ts): grunddockan är förvald, ett ord som inte passar
// ger den och en rad på vanlig svenska (aldrig ett tekniskt fel), hela sekvensen går närmast skon först, ur läget och inte ur numret,
// en väntan följer med till en annan docka med sin källa, och givens källa (Danilos standardgiv eller Frasses variant)
// byter bara givarna till kort 1 och 2. Och valet av kort: en plats tar kort 1–7, kort 1 och 2 som hela givar och kort 3–7 som
// samlingen säger (källans väg till handbytet följd av givens andra halva); ett kort dockan saknar spelas aldrig som något
// annat, och varje dockas samling pekar bara på rörelser som finns och som lägger det kort den säger. En giv samlingen går
// förbi (Danilos till plats 7, som vänder kortet genom kortet på plats 6) spelas aldrig där ett kort ligger i dess väg, med
// vilken källa som helst; där inget ligger i vägen spelas den valda källans, som personen/ny_dealer.py --fran-vilan räknar
// med (kontraktet mellan dockan/ och personen/). Och ?giv= spelar en rörelse: ett ankare och en samling ligger bland
// rörelserna men sägs i vanliga ord.
//   node --test dockan/tester/editor-dockval.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {dockord, dockorna, dockval, forbigangen, forbigangnaIFoljden, fransSkon, givKallor, givensKalla, givval, helaSekvensen, kallval, kortetsOrd, kortval, lyftPlats, rorelseFor, rorelseFran, rorelsensOrd, sekvensUtanKalla, sekvensensNamn, vantanTill, type Samling} from '../editor/dockval.ts';
import {ensam, kortFor, sekvens, type Motion} from '../editor/rorelse.ts';
import {STANDARD} from '../../standarden/standard.ts';
import {GRUND} from '../kropp/doll.ts';
import {LIVE} from '../../standarden/table-live.ts';

test('grunddockan is the default, and a word that does not fit gives her and a plain line, never an error', () => {
  assert.equal(dockorna()[0], GRUND.name); assert.equal(STANDARD.dockor[0], GRUND.name);
  assert.deepEqual(dockval('grund'), {docka: 'grund', rad: ''});
  assert.deepEqual(dockval('Grund'), {docka: 'grund', rad: ''}, 'a doll written with a capital');
  assert.deepEqual(dockval(null), {docka: 'grund', rad: ''});
  assert.deepEqual(dockval(''), {docka: 'grund', rad: ''});
  const xyz = dockval('xyz'); assert.equal(xyz.docka, 'grund'); assert.equal(xyz.rad, 'Det finns ingen docka som heter ”xyz”. Här visas Grunddockan.');
  assert.doesNotMatch(xyz.rad, /\?|=|docka=|\.json/, 'what he reads carries no address words or file names');
  // the real dealers in the film are the sources of her motions, not dolls to choose
  for (const kalla of Object.keys(LIVE.dealer.styles)) {
    assert.ok(!dockorna().includes(kalla), `${kalla} is no doll`);
    const v = dockval(kalla); assert.equal(v.docka, 'grund'); assert.match(v.rad, /riktiga dealrarna i filmen, ingen docka: hans rörelser finns hos Grunddockan/);
  }
  assert.deepEqual([dockord('grund').namn, dockord('prov').namn, dockord('prov').han, dockord('prov').honom], ['Grunddockan', 'Prov', 'han', 'honom']);
});

test('a seat without a lifted deal shows the nearest one, and only says so when he asked for the seat', () => {
  const finns = new Set(['lyft-prov-p1', 'lyft-prov-p4', 'lyft-prov-p7', 'lyft-prov-vantan-1', 'lyft-annan-p2']);
  assert.deepEqual(lyftPlats(finns, 'prov', 4, true), {plats: 4, rad: ''});
  assert.deepEqual(lyftPlats(finns, 'prov', 2, true), {plats: 1, rad: 'Prov har ingen giv till plats 2 lyft ur filmen än. Här visas given till plats 1.'});
  assert.deepEqual(lyftPlats(finns, 'prov', 6, false), {plats: 7, rad: ''});
  // between two seats equally far off by number, the one farther from the shoe, by where it lies (as before the change of 2026-11-29)
  assert.equal(lyftPlats(new Set(['lyft-prov-p1', 'lyft-prov-p3']), 'prov', 2, false)?.plats, 3);
  assert.equal(lyftPlats(new Set(['lyft-prov-p5', 'lyft-prov-p7']), 'prov', 6, false)?.plats, 7);
  assert.equal(lyftPlats(finns, 'nisse', 4, true), null);
  assert.deepEqual([rorelsensOrd('lyft-prov-p4'), rorelsensOrd('lyft-prov-p2c2'), rorelsensOrd('lyft-prov-vantan-2'), rorelsensOrd('lyft-prov-p4-troget3')], ['given till plats 4', 'andra kortet till plats 2', 'väntan 2', 'lyft-prov-p4-troget3']);
});

test('the whole sequence deals nearest the shoe first, by where the places lie, as the dealer in the film does', () => {
  // the order comes from the distance to the shoe in the live table's measures, not from the numbers
  const shoe = STANDARD.sko.front, far = (p: number) => { const at = STANDARD.kortplatser().find(k => k.id === `P${p}.C1`)!.at; return Math.hypot(at[0] - shoe[0], at[2] - shoe[2]); };
  const order = fransSkon([1, 2, 3, 4, 5, 6, 7]);
  for (let i = 1; i < order.length; i++) assert.ok(far(order[i - 1]) <= far(order[i]), `${order[i - 1]} före ${order[i]}`);
  // the shoe stands at the dealer's left, by seat 1 (the picture's right), and seat 7 is farthest from it
  assert.equal(order[0], 1); assert.equal(order.at(-1), 7);
  const finns = new Set(['lyft-prov-p2', 'lyft-prov-p4', 'lyft-prov-p7', 'lyft-prov-vantan-1', 'lyft-prov-vantan-2']);
  assert.deepEqual(helaSekvensen(finns, 'prov'), ['vantan-1', 'p2', 'p4', 'p7', 'vantan-2']);
  assert.deepEqual(helaSekvensen(new Set(['lyft-prov-p1']), 'prov'), ['p1']);
  // the first card to all seven seats, with the way to the shoe and home; the second cards (p<n>c2) are not in it
  const alla = new Set(['vantan-1', 'till-skon', 'hem', 'vantan-2', ...[1, 2, 3, 4, 5, 6, 7].flatMap(p => [`p${p}`, `p${p}c2`])].map(x => `lyft-prov-${x}`));
  assert.deepEqual(helaSekvensen(alla, 'prov'), ['vantan-1', 'till-skon', ...order.map(p => `p${p}`), 'hem', 'vantan-2']);
});

test('grunddockan plays the default variant of her collection for a seat, and her whole sequence mixes the dealers', () => {
  const samling = {forval: {'vantan-1': 'lyft-grund-vantan-danilo-1', 'vantan-2': 'lyft-grund-vantan-frasse-1', 'till-skon': 'lyft-grund-till-skon', hem: 'lyft-grund-hem', p4: 'lyft-grund-p4-danilo', p5: 'lyft-grund-p5-frasse'}};
  const finns = new Set([...Object.values(samling.forval), 'lyft-grund-p4-frasse', 'lyft-grund-p5-danilo']);
  assert.equal(rorelseFor('grund', 'p5', samling), 'lyft-grund-p5-frasse'); assert.equal(rorelseFor('prov', 'p5'), 'lyft-prov-p5');
  assert.deepEqual(lyftPlats(finns, 'grund', 6, true, samling), {plats: 5, rad: 'Grunddockan har ingen giv till plats 6 lyft ur filmen än. Här visas given till plats 5.'});
  assert.deepEqual(helaSekvensen(finns, 'grund', samling), ['vantan-danilo-1', 'till-skon', 'p4-danilo', 'p5-frasse', 'hem', 'vantan-frasse-1']);
  // (a short name in ?sekvens= is the collection's default for it; a full name, and a name she has as it stands, stay; a doll without a collection keeps its names)
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['vantan-1', 'till-skon', 'p4', 'p5', 'p4-frasse', 'hem', 'p9'], samling), ['vantan-danilo-1', 'till-skon', 'p4-danilo', 'p5-frasse', 'p4-frasse', 'hem', 'p9']);
  assert.deepEqual(sekvensensNamn(new Set(['lyft-prov-p4']), 'prov', ['p4']), ['p4']);
  assert.deepEqual([rorelsensOrd('lyft-grund-p4-danilo'), rorelsensOrd('lyft-grund-p2c2-frasse'), rorelsensOrd('lyft-grund-vantan-frasse-1')], ['given till plats 4 (Danilo)', 'andra kortet till plats 2 (Frasse)', 'väntan 1 (Frasse)']);
});

test('a wait follows to the other doll with its source, the whole part after lyft-<docka>-, when she has it', () => {
  const finns = new Set(['lyft-grund-vantan-danilo-1', 'lyft-grund-vantan-frasse-2', 'lyft-anna-vantan-frasse-2', 'lyft-grund-p4-danilo', 'lyft-anna-p4-danilo']);
  assert.equal(vantanTill(finns, 'grund', 'lyft-grund-vantan-frasse-2', 'anna'), 'lyft-anna-vantan-frasse-2', 'the same wait from the same dealer');
  assert.equal(vantanTill(finns, 'anna', 'lyft-anna-vantan-frasse-2', 'grund'), 'lyft-grund-vantan-frasse-2', 'and back');
  assert.equal(vantanTill(finns, 'grund', 'lyft-grund-vantan-danilo-1', 'anna'), null, 'a wait she does not have: the seat follows instead');
  assert.equal(vantanTill(finns, 'grund', 'lyft-grund-p4-danilo', 'anna'), null, 'a give is not a wait');
  assert.equal(vantanTill(finns, 'grund', null, 'anna'), null);
});

test('the give\'s source: Danilo\'s give is the default, Frasse\'s the variant chosen with ?kalla=, and only the gives to card 1 and 2 follow', () => {
  const samling = {standard: {kalla: 'danilo'}, forval: {'vantan-1': 'lyft-grund-vantan-danilo-1', 'till-skon': 'lyft-grund-till-skon', hem: 'lyft-grund-hem', p4: 'lyft-grund-p4-danilo', p4c2: 'lyft-grund-p4c2-danilo', p6: 'lyft-grund-p6-danilo'}};
  const finns = new Set([...Object.values(samling.forval), 'lyft-grund-p4-frasse', 'lyft-grund-p4c2-frasse', 'lyft-grund-vantan-frasse-1', 'lyft-grund-bytet-p4c3-danilo']);
  assert.deepEqual(givKallor(samling), ['danilo', 'frasse'], 'the standard give\'s source first');
  assert.deepEqual(givKallor({forval: {}, standard: {kalla: 'frasse'}}), ['frasse', 'danilo']);
  assert.deepEqual(kallval('Frasse'), {kalla: 'frasse', rad: ''}); assert.deepEqual(kallval(null), {kalla: null, rad: ''});
  assert.equal(kallval('olle').kalla, null); assert.match(kallval('olle').rad, /ingen källa som heter ”olle”.*Danilo och Frasse/);
  // (the variant where the doll has it, else the default: seat 6 has no give from Frasse here)
  assert.equal(rorelseFran(finns, 'grund', 'p4', 'frasse', samling), 'lyft-grund-p4-frasse');
  assert.equal(rorelseFran(finns, 'grund', 'p6', 'frasse', samling), 'lyft-grund-p6-danilo');
  assert.equal(rorelseFran(finns, 'grund', 'p4', null, samling), 'lyft-grund-p4-danilo', 'no word: the standard give');
  assert.equal(rorelseFran(finns, 'grund', 'vantan-1', 'frasse', samling), 'lyft-grund-vantan-danilo-1', 'a wait is no give: the choice leaves it');
  assert.equal(rorelseFran(finns, 'grund', 'hem', 'frasse', samling), 'lyft-grund-hem');
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['till-skon', 'p4', 'p4c2', 'p4-danilo', 'p6', 'bytet-p4c3-danilo', 'hem'], samling, 'frasse'),
    ['till-skon', 'p4-frasse', 'p4c2-frasse', 'p4-danilo', 'p6-danilo', 'bytet-p4c3-danilo', 'hem'], 'a name that says its source stays');
  assert.deepEqual(helaSekvensen(finns, 'grund', samling, 'frasse'), ['vantan-danilo-1', 'till-skon', 'p4-frasse', 'p6-danilo', 'hem']);
  assert.deepEqual([givensKalla('lyft-grund-p4-frasse'), givensKalla('lyft-viktor-p4c2-danilo'), givensKalla('lyft-grund-hem'), givensKalla('lyft-grund-vantan-frasse-1'), givensKalla('lyft-grund-bytet-p4c3-danilo')], ['frasse', 'danilo', null, null, null]);
  assert.equal(sekvensUtanKalla('till-skon,p4-frasse,p6c2-danilo,bytet-p4c3-danilo,hem'), 'till-skon,p4,p6c2,bytet-p4c3-danilo,hem'); assert.equal(sekvensUtanKalla('1'), '1');
});

test('a give the collection passes over is not played where a card lies in its way (Danilo\'s to seat 7 over a card on seat 6), whatever source is chosen; where none lies, and alone, the chosen source\'s plays', () => {
  // (som samlingen har det: Frasses giv är förvalet till plats 7, och Danilos, standardgivens, finns som variant, riktad om
  // från hans giv till plats 6; den går över plats 6, och ett kort som ligger där är i dess väg)
  const samling: Samling = {standard: {kalla: 'danilo'}, forval: {'till-skon': 'lyft-grund-till-skon', hem: 'lyft-grund-hem', p6: 'lyft-grund-p6-danilo', p7: 'lyft-grund-p7-frasse', p7c2: 'lyft-grund-p7c2-danilo'},
    kortplatser: {'P7.C1': {forval: 'lyft-grund-p7-frasse', varfor: 'inte standardgiven: Frasses, hans giv riktad om från P7.C2 (47 mm); Danilos giv dit (riktad om från plats 6) vänder kortet genom ett kort som ligger på plats 6; Frasses egen giv dit tills den är rättad',
      varianter: [{kalla: 'danilo', hela: 'lyft-grund-p7-danilo', riktadFran: 'P6.C2'}, {kalla: 'frasse', hela: 'lyft-grund-p7-frasse', riktadFran: 'P7.C2'}]},
    'P6.C1': {forval: 'lyft-grund-p6-danilo', varfor: 'standardgiven: Danilos', varianter: [{kalla: 'danilo', hela: 'lyft-grund-p6-danilo'}, {kalla: 'frasse', hela: 'lyft-grund-p6-frasse'}]}}};
  const finns = new Set([...Object.values(samling.forval), 'lyft-grund-p6-frasse', 'lyft-grund-p7-danilo', 'lyft-grund-p7c2-frasse', 'lyft-grund-p4-danilo', 'lyft-grund-bytet-p6-danilo']);
  const skal = 'Danilos giv dit (riktad om från plats 6) vänder kortet genom ett kort som ligger på plats 6; Frasses egen giv dit tills den är rättad';
  assert.deepEqual(forbigangen('grund', 'p7', samling), {giv: 'lyft-grund-p7-danilo', forval: 'lyft-grund-p7-frasse', skal, over: 6});
  assert.equal(forbigangen('grund', 'p6', samling), null, 'the standard give is the default there'); assert.equal(forbigangen('grund', 'p7c2', samling), null, 'no word for the card place'); assert.equal(forbigangen('grund', 'vantan-1', samling), null);
  // (ett kort ligger på plats 6: förvalet till plats 7, vilken källa som än är vald, i hela sekvensen och i en sekvens)
  for (const kalla of [null, 'danilo', 'frasse']) {
    assert.equal(helaSekvensen(finns, 'grund', samling, kalla).find(x => x.startsWith('p7')), 'p7-frasse', `hela sekvensen, ${kalla}`);
    assert.deepEqual(sekvensensNamn(finns, 'grund', ['till-skon', 'p6', 'p7', 'hem'], samling, kalla).slice(2), ['p7-frasse', 'hem'], `?sekvens=till-skon,p6,p7,hem, ${kalla}`);
  }
  assert.deepEqual(helaSekvensen(finns, 'grund', samling, 'danilo'), ['till-skon', 'p6-danilo', 'p7-frasse', 'hem']);
  assert.deepEqual(helaSekvensen(finns, 'grund', samling, 'frasse'), ['till-skon', 'p6-frasse', 'p7-frasse', 'hem']);
  // (kortet på plats 6 lagt av ett namn som säger sin källa, eller av givens andra halva: det ligger lika mycket i vägen)
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['till-skon', 'p6-frasse', 'p7', 'hem'], samling, 'danilo'), ['till-skon', 'p6-frasse', 'p7-frasse', 'hem']);
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['till-skon', 'bytet-p6-danilo', 'p7', 'hem'], samling, 'danilo'), ['till-skon', 'bytet-p6-danilo', 'p7-frasse', 'hem']);
  // (inget kort på plats 6 när kortet till plats 7 ges: den valda källans giv, som personen/ny_dealer.py --fran-vilan räknar med)
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['till-skon', 'p7', 'hem'], samling, 'danilo'), ['till-skon', 'p7-danilo', 'hem']);
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['till-skon', 'p4', 'p7', 'hem'], samling, 'danilo'), ['till-skon', 'p4-danilo', 'p7-danilo', 'hem']);
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['till-skon', 'p7', 'p6', 'hem'], samling, 'danilo'), ['till-skon', 'p7-danilo', 'p6-danilo', 'hem'], 'seat 6 after seat 7');
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['till-skon', 'p7', 'hem'], samling, null), ['till-skon', 'p7-frasse', 'hem'], 'without a source the default, as always');
  assert.equal(rorelseFran(finns, 'grund', 'p7', 'danilo', samling, new Set([6])), 'lyft-grund-p7-frasse');
  assert.equal(rorelseFran(finns, 'grund', 'p7', 'danilo', samling, new Set([1, 2, 3, 4, 5])), 'lyft-grund-p7-danilo');
  assert.equal(rorelseFran(finns, 'grund', 'p7c2', 'frasse', samling, new Set([6, 7])), 'lyft-grund-p7c2-frasse', 'only the give the collection passes over');
  // (säger samlingen inte vilken plats given går över, är varje kort som ligger i dess väg)
  const utanPlats: Samling = {...samling, kortplatser: {'P7.C1': {...samling.kortplatser!['P7.C1'], varianter: [{kalla: 'danilo', hela: 'lyft-grund-p7-danilo'}, {kalla: 'frasse', hela: 'lyft-grund-p7-frasse'}]}}};
  assert.equal(forbigangen('grund', 'p7', utanPlats)?.over, null);
  assert.equal(rorelseFran(finns, 'grund', 'p7', 'danilo', utanPlats, new Set([2])), 'lyft-grund-p7-frasse'); assert.equal(rorelseFran(finns, 'grund', 'p7', 'danilo', utanPlats, new Set()), 'lyft-grund-p7-danilo');
  // (ensam ligger inget kort på bordet: den valda källans giv går att se, och ett namn som säger sin källa står som det är)
  assert.equal(rorelseFran(finns, 'grund', 'p7', 'danilo', samling), 'lyft-grund-p7-danilo');
  assert.deepEqual(kortval(finns, 'grund', 7, 1, 'danilo', samling), {rorelser: ['lyft-grund-p7-danilo'], sekvens: false});
  assert.deepEqual(sekvensensNamn(finns, 'grund', ['p7-danilo'], samling, 'danilo'), ['p7-danilo']);
  // (raden han läser när källan han valde inte spelas: kortet, varför och skälet i samlingens ord, inga filnamn)
  assert.deepEqual(forbigangnaIFoljden('grund', helaSekvensen(finns, 'grund', samling, 'danilo'), 'danilo', samling), [`Första kortet till plats 7 ges med Frasses giv, eftersom ett kort ligger på plats 6: ${skal}.`]);
  assert.deepEqual(forbigangnaIFoljden('grund', helaSekvensen(finns, 'grund', samling, 'frasse'), 'frasse', samling), [], 'Frasse\'s own give plays there');
  assert.deepEqual(forbigangnaIFoljden('grund', helaSekvensen(finns, 'grund', samling), null, samling), [], 'without a source the default plays, as always');
  assert.deepEqual(forbigangnaIFoljden('grund', ['till-skon', 'p7-danilo', 'hem'], 'danilo', samling), [], 'nothing lies on seat 6: nothing to say');
  // (en följd som själv skriver ut given vid namn efter ett kort på plats 6, som en tagning sparad före rättningen, spelar den, och raden säger det)
  assert.deepEqual(forbigangnaIFoljden('grund', ['till-skon', 'p6-danilo', 'p7-danilo', 'hem'], null, samling), [`Första kortet till plats 7 spelas här med Danilos giv, fast ett kort ligger på plats 6: ${skal}.`]);
  // (som byggt: varje dockas samling går förbi Danilos giv till plats 7, över plats 6; hela sekvensen med Danilo vald spelar
  // förvalet dit, och en sekvens med plats 7 utan kort på plats 6 hans egen)
  const DATA = new URL('../rorelser/', import.meta.url), alla = new Set(readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));
  for (const docka of [...alla].flatMap(f => /^samling-([a-z0-9]+)$/.exec(f)?.[1] ?? [])) {
    const s = JSON.parse(readFileSync(new URL(`samling-${docka}.json`, DATA), 'utf8')) as Samling, forbi = forbigangen(docka, 'p7', s), kort = (n: string) => n.slice(`lyft-${docka}-`.length);
    assert.ok(forbi && alla.has(forbi.giv) && alla.has(forbi.forval), `${docka}: the collection passes over a give to seat 7 that exists, for one that exists`);
    assert.equal(forbi!.over, 6, `${docka}: over seat 6`);
    assert.ok(!helaSekvensen(alla, docka, s, 'danilo').includes(kort(forbi!.giv)), `${docka}: not in the whole sequence with Danilo`);
    assert.ok(sekvensensNamn(alla, docka, ['till-skon', 'p7', 'hem'], s, 'danilo').includes(kort(forbi!.giv)), `${docka}: Danilo's own to seat 7 where nothing lies on seat 6`);
  }
});

test('a sequence as personen/ny_dealer.py --fran-vilan writes it (till-skon,p<plats>,hem with --kalla) plays the gives it counts frames from, for every seat, source and doll', () => {
  // (ny_dealer.py rorelsen: en giv till kort 1 med --kalla är lyft-<docka>-p<plats>-<källa>, utan --kalla samlingens förval;
  // filmens rutor stäms av mot de rörelserna, och en annan giv i editorn stoppar steg 5. Med plats 6 före plats 7 och Danilo
  // går editorn förbi hans giv till plats 7, och där läser ny_dealer.py inte samma regel än, se dockan/README.md.)
  const DATA = new URL('../rorelser/', import.meta.url), alla = new Set(readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));
  const dockor = [...alla].flatMap(f => /^samling-([a-z0-9]+)$/.exec(f)?.[1] ?? []); assert.ok(dockor.length >= 1);
  for (const docka of dockor) {
    const s = JSON.parse(readFileSync(new URL(`samling-${docka}.json`, DATA), 'utf8')) as Samling, kort = (n: string) => n.slice(`lyft-${docka}-`.length);
    for (const kalla of [null, ...givKallor(s)]) {
      const nyDealer = (p: number) => kalla ? (alla.has(`lyft-${docka}-p${p}-${kalla}`) ? `p${p}-${kalla}` : null) : (s.forval[`p${p}`] ? kort(s.forval[`p${p}`]) : null);
      for (const p of [1, 2, 3, 4, 5, 6, 7]) { const giv = nyDealer(p); if (!giv) continue;
        assert.deepEqual(sekvensensNamn(alla, docka, ['till-skon', `p${p}`, 'hem'], s, kalla), ['till-skon', giv, 'hem'], `${docka}, --plats ${p}${kalla ? ` --kalla ${kalla}` : ''}`); }
      // (flera platser, i den ordning han skriver dem, utan plats 6 före plats 7)
      for (const platser of [[1, 4, 7], [4, 7], [7, 6]]) {
        const givar = platser.map(nyDealer); if (givar.some(g => !g)) continue;
        assert.deepEqual(sekvensensNamn(alla, docka, ['till-skon', ...platser.map(p => `p${p}`), 'hem'], s, kalla), ['till-skon', ...givar, 'hem'], `${docka}, --plats ${platser.join()}${kalla ? ` --kalla ${kalla}` : ''}`);
      }
    }
  }
});

test('?giv= plays a motion; an anchor or a collection, which lie among the motions, is said in plain words and nothing else is shown', () => {
  const finns = new Set(['lyft-grund-p4-danilo', 'ankare-vila-grund', 'ankare-skon-grund', 'ankare-byte-grund-frasse', 'samling-grund', 'samling-camila']);
  assert.deepEqual(givval('lyft-grund-p4-danilo', finns), {giv: 'lyft-grund-p4-danilo', fel: null});
  for (const [namn, ord] of [['ankare-vila-grund', /vilan \(A1\)/], ['ankare-skon-grund', /redo vid skon \(A2\.3\)/], ['ankare-byte-grund-frasse', /handbytet \(A2M\) hos Frasse/], ['samling-grund', /Grunddockans samling/], ['samling-camila', /Camilas samling/]] as const) {
    const v = givval(namn, finns); assert.equal(v.giv, null, namn); assert.match(v.fel ?? '', ord, namn); assert.match(v.fel ?? '', /ingen rörelse/, namn);
  }
  assert.deepEqual(givval('lyft-grund-p9', finns), {giv: null, fel: 'Det finns ingen rörelse som heter lyft-grund-p9: inget visas i stället för fel rörelse.'});
  assert.equal(givval('Lyft-grund-p4-danilo', finns).giv, null, 'the names are written in small letters'); assert.equal(givval('../server', finns).giv, null);
  // (bland filerna som de ligger: allt som inte heter lyft- är ett ankare eller en samling, och sägs)
  const DATA = new URL('../rorelser/', import.meta.url), filer = readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)), alla = new Set(filer);
  for (const namn of filer.filter(f => !f.startsWith('lyft-'))) { const v = givval(namn, alla); assert.equal(v.giv, null, namn); assert.match(v.fel ?? '', /(ankare|samling).*ingen rörelse/i, namn); }
  for (const namn of filer.filter(f => f.startsWith('lyft-')).slice(0, 20)) assert.equal(givval(namn, alla).giv, namn);
});

test('a seat takes cards 1 to 7: cards 1 and 2 are whole gives, cards 3 to 7 play as the collection says, and a card the doll lacks says why', () => {
  const samling = {standard: {kalla: 'danilo'}, forval: {p4: 'lyft-grund-p4-danilo', p4c2: 'lyft-grund-p4c2-danilo', p6: 'lyft-grund-p6-danilo'},
    rader: {'P4.C3': {kalla: 'danilo', spelas: 'till-bytet-danilo,bytet-p4c3-danilo'}, 'P4.C4': {kalla: 'frasse', spelas: 'till-bytet-frasse,bytet-p4c4-frasse'}, 'P4.C5': {kalla: 'frasse', spelas: 'till-bytet-frasse,bytet-p4c5-frasse'}}};
  const finns = new Set([...Object.values(samling.forval), 'lyft-grund-p4-frasse', 'lyft-grund-p4c2-frasse', 'lyft-grund-till-bytet-danilo', 'lyft-grund-till-bytet-frasse', 'lyft-grund-bytet-p4c3-danilo', 'lyft-grund-bytet-p4c4-frasse']);
  assert.deepEqual(kortval(finns, 'grund', 4, 1, null, samling), {rorelser: ['lyft-grund-p4-danilo'], sekvens: false});
  assert.deepEqual(kortval(finns, 'grund', 4, 2, null, samling), {rorelser: ['lyft-grund-p4c2-danilo'], sekvens: false});
  assert.deepEqual(kortval(finns, 'grund', 4, 2, 'frasse', samling), {rorelser: ['lyft-grund-p4c2-frasse'], sekvens: false}, 'the source he chose, for cards 1 and 2');
  // cards 3 to 7 come from one source each, whatever source he chose for the gives
  assert.deepEqual(kortval(finns, 'grund', 4, 3, 'frasse', samling), {rorelser: ['lyft-grund-till-bytet-danilo', 'lyft-grund-bytet-p4c3-danilo'], sekvens: true});
  assert.deepEqual(kortval(finns, 'grund', 4, 4, null, samling), {rorelser: ['lyft-grund-till-bytet-frasse', 'lyft-grund-bytet-p4c4-frasse'], sekvens: true});
  // a card she lacks cannot be chosen, and says why in plain words: no row, a row whose motion is gone, a second card that is not lifted, a doll without a collection
  assert.deepEqual(kortval(finns, 'grund', 4, 6, null, samling), {saknas: 'Grunddockan har inget sjätte kort till plats 4 lyft ur filmen än.'});
  assert.deepEqual(kortval(finns, 'grund', 4, 5, null, samling), {saknas: 'Grunddockan har inget femte kort till plats 4 lyft ur filmen än.'}, 'the row is there, its motion is not');
  assert.deepEqual(kortval(finns, 'grund', 6, 2, null, samling), {saknas: 'Grunddockan har inget andra kort till plats 6 lyft ur filmen än.'});
  assert.deepEqual(kortval(new Set(['lyft-prov-p4']), 'prov', 4, 3), {saknas: 'Prov har inget tredje kort till plats 4 lyft ur filmen än.'});
  assert.ok('saknas' in kortval(finns, 'grund', 8, 1, null, samling) && 'saknas' in kortval(finns, 'grund', 4, 0, null, samling));
  for (const v of [kortval(finns, 'grund', 4, 6, null, samling), kortval(finns, 'grund', 6, 2, null, samling)]) assert.doesNotMatch('saknas' in v ? v.saknas : '', /lyft-|\.json|P\d\.C\d/, 'what he reads carries no file names');
  assert.deepEqual([kortetsOrd(4, 1), kortetsOrd(4, 3), kortetsOrd(1, 7)], ['första kortet till plats 4', 'tredje kortet till plats 4', 'sjunde kortet till plats 1']);
  assert.deepEqual([rorelsensOrd('lyft-grund-till-bytet-danilo'), rorelsensOrd('lyft-grund-bytet-p4c3-danilo'), rorelsensOrd('lyft-viktor-bytet-p2-frasse')], ['kortet ur skon till handbytet (Danilo)', 'tredje kortet från handbytet till plats 4 (Danilo)', 'kortet från handbytet till plats 2 (Frasse)']);
});

test('every doll\'s collection: each of the 49 cards is either played by motions the doll has or said to be missing, and a later card goes together and names its card', () => {
  const DATA = new URL('../rorelser/', import.meta.url), filer = readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)), finns = new Set(filer);
  const las = <X>(namn: string) => JSON.parse(readFileSync(new URL(`${namn}.json`, DATA), 'utf8')) as X;
  const dockor = filer.flatMap(f => /^samling-([a-z0-9]+)$/.exec(f)?.[1] ?? []);
  assert.ok(dockor.includes('grund'), 'grunddockan has a collection');
  for (const docka of dockor) {
    const samling = las<Samling>(`samling-${docka}`); let finnsKort = 0;
    for (const plats of [1, 2, 3, 4, 5, 6, 7]) for (const kort of [1, 2, 3, 4, 5, 6, 7]) {
      const v = kortval(finns, docka, plats, kort, null, samling);
      if ('saknas' in v) { assert.match(v.saknas, new RegExp(`kort till plats ${plats} lyft ur filmen än\\.$`)); continue; }
      finnsKort++;
      for (const n of v.rorelser) assert.ok(finns.has(n) && n.startsWith(`lyft-${docka}-`), `${docka} P${plats}.C${kort}: ${n}`);
      assert.equal(v.sekvens, kort > 2, `${docka} P${plats}.C${kort}: only the later cards are two motions`);
      // (the motion lays the card it is chosen for)
      assert.deepEqual([las<Motion>(v.rorelser.at(-1)!).to].flat(), [`P${plats}.C${kort}`], `${docka} P${plats}.C${kort}`);
    }
    assert.ok(finnsKort >= 14, `${docka}: at least cards 1 and 2 to every seat`);
  }
  // grunddockan's third card to seat 4, as the page plays it: the way to the handover and the half after it meet, and the list of parts says which card
  const grund = las<Samling>('samling-grund'), tredje = kortval(finns, 'grund', 4, 3, null, grund);
  assert.ok('rorelser' in tredje);
  const foljd = sekvens(tredje.rorelser.map(namn => ({namn, rorelse: las<Motion>(namn)})));
  assert.deepEqual(foljd.sekvens!.broar, [], 'nothing has to be put in between');
  assert.ok(foljd.sekvens!.skarvar.every(s => s.mm < 1), 'the two halves meet in the handover');
  assert.match(foljd.delar.map(d => d.namn).join(' | '), /^Kortet ur skon till handbytet: \S+ \| Kort 3 till plats 4: \S+$/);
  assert.deepEqual(ensam(las<Motion>('lyft-grund-p4c2-danilo'), 4).delar.map(d => d.namn), ['Kortet ur skon till handbytet', 'Handbytet till plats 4, kort 2', 'Handen hem till skon']);
  assert.equal(kortFor(las<Motion>('lyft-grund-p4-danilo')), 1); assert.equal(kortFor(las<Motion>('lyft-grund-vantan-danilo-1')), null);
});
