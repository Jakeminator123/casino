// Skyddar: kontraktet mellan de lyfta rörelserna (dockan/rorelser/lyft-*.json) och dockans editor
// (dockan/editor/rorelse.ts) där rörelser möts. En sekvens går bara ihop där en rörelse slutar i det ankare nästa
// börjar i: vilan (A1), redo vid skon (A2.3) och handbytet (A2M, ett per källa, så två halvor av en giv paras bara inom
// samma källa). Saknas vägen till skon eller hem sätts den enda som passar in; annars stannar det med ett fel. Och bilden
// editorn ritar (rorelse.ts bilden, som editor.ts stall ritar) har nästa kort i skon där standarden har kortet i skon,
// aldrig där ett klipps första ruta har kortet (ett klipp ur handbytet har det i handen, 342 mm därifrån), och inga två
// ritade kort skär genom varandra, genom varje lyft rörelse och dockornas hela sekvenser och rundor, med varje källa vald
// och utan (det dragna kortet går framför nästa kort i skon, dockan/verktyg/lyft-till-docka.ts; en giv samlingen går förbi
// spelas inte där ett kort ligger i dess väg, dockan/editor/dockval.ts forbigangen, och där inget ligger i vägen, med ett
// kort på var och en av de andra platserna, går den inte genom något). Kortet som läggs över ett annat bärs hela vägen
// över det lägre kortet, också mellan rörelsens rutor.
//   node --test dockan/tester/editor-sekvens.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {LIVE, liveShoeCard} from '../../standarden/table-live.ts';
import {CARD} from '../../standarden/space.ts';
import {ankaret, bilden, ensam, kortetISkon, langd, sekvens, type Card, type Foljd, type Motion, type Namngiven} from '../editor/rorelse.ts';
import {forbigangen, helaSekvensen, lyftaPlatser, rorelseFor, sekvensensNamn, type Samling} from '../editor/dockval.ts';
import {handelserAv, oppningen, ordna, rundtext} from '../editor/ordnare.ts';

const DATA = new URL('../rorelser/', import.meta.url);
const lyft = (namn: string): Namngiven => ({namn, rorelse: JSON.parse(readFileSync(new URL(`${namn}.json`, DATA), 'utf8')) as Motion});
/** Grunddockans rörelser (lyft-grund-<del>; de ur Danilos givar och väntor slutar på -danilo). */
const grund = (...delar: string[]) => delar.map(x => lyft(`lyft-grund-${x}`));
const mm = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000;
const FINNS = new Set(readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));

test('en rättning tar över rätt kort och insamlingen räknar bara kort som faktiskt delats ut', () => {
  const giv = grund('p1-danilo')[0], kort = giv.rorelse.frames.at(-1)!.card;
  const stilla = grund('vantan-danilo-1')[0].rorelse, ruta = stilla.frames[0];
  const tre = {...stilla, ankare: {borjan: 'A2.3', slut: 'A2.3'}, frameCount: 3, frames: [ruta, ruta, ruta], to: []};
  const rattat = {...kort, c: [kort.c[0] + 0.003, kort.c[1], kort.c[2]]};
  const ratta: Namngiven = {namn: 'ratta', rorelse: {...tre, made: {moment: {id: 'RATTA', plats: 'P1.C1'}}, frames: [kort, rattat, rattat].map(card => ({...ruta, card}))}};
  const samla: Namngiven = {namn: 'samla', rorelse: {...tre, made: {moment: {id: 'KORT-IN'}},
    frames: ['P1', 'hand', 'lada'].map(plats => ({...ruta, bord: [{slag: 'kortbunt', c: [...kort.c], plats, antal: 2}]}))}};
  const f = sekvens([giv, ratta, {namn: 'stilla', rorelse: tre}, samla, {namn: 'stilla', rorelse: tre}]);
  const vid = (i: number) => bilden(f, i / f.fps), slutGiv = giv.rorelse.frames.length - 1;
  assert.equal(vid(slutGiv + 1).lagda.length, 0, 'kortet i handen visas bara en gång under rättningen');
  assert.deepEqual(vid(slutGiv + 3).lagda.map(k => k.c), [rattat.c], 'bara det rättade kortet ligger kvar');
  assert.deepEqual(vid(slutGiv + 6).frame.bord?.map(b => [b.plats, b.antal]), [['lada', 1]], 'lådan får ett kort från den enda given');
  assert.deepEqual(vid(slutGiv + 6).lagda, []);
  assert.deepEqual(bilden(f, langd(f)).lagda, [], 'insamlade kort dyker inte upp igen efteråt');
});

test('en giv kan rättas i sitt eget A3-ankare och fortsätta i sin hemväg', () => {
  const [giv, hem, annan] = grund('p1-danilo', 'hem-till-bytet-p1-danilo', 'hem-till-bytet-p1-frasse');
  const ref = hem.rorelse.made!.from!, i = hem.rorelse.made!.svans!.ruta;
  const slut = giv.rorelse.frames[i], ank = hem.rorelse.ankare!.borjan;
  const snett = {...slut, card: {...slut.card, c: [slut.card.c[0] + 0.008, ...slut.card.c.slice(1)]}};
  const ratta: Namngiven = {namn: 'rätta', rorelse: {...giv.rorelse, frameCount: 12, frames: [...Array(5).fill(snett), ...Array(7).fill(slut)], to: [],
    ankare: {borjan: ank, slut: ank}, made: {from: ref, to: ref, moment: {id: 'RATTA', plats: 'P1.C1'}}}};
  const f = sekvens([giv, ratta, hem]);
  assert.deepEqual(f.sekvens!.klipp, [i, null, null]);
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0, 0]);
  assert.ok(!f.sekvens!.borjar.includes(i + 1), 'det redan lagda kortet byts inte i skarven till rättningen');
  assert.ok(mm(f.frames[i + 1].card.c, f.frames[i].card.c) < 1, 'ansatsen följer faktiskt läge på kortet');
  assert.equal(bilden(f, langd(f)).lagda.length, 1, 'det rättade kortet ligger kvar exakt en gång vid handbytet');
  assert.throws(() => sekvens([giv, ratta, annan]), /Sekvensen går inte ihop/);
});

test('the editor\'s picture of a part clip that starts in the handover has the next card where the standard has the shoe card, not at its own first frame', () => {
  const m = lyft('lyft-grund-bytet-p4-danilo').rorelse, b = bilden(ensam(m, 4), 0), sko = liveShoeCard().centre;
  assert.equal(ankaret(m, 'borjan').namn, 'A2M');
  assert.ok(mm(b.frame.card.c, sko) > 300, `klippets första kort ligger ${mm(b.frame.card.c, sko).toFixed(0)} mm från skon`);
  assert.ok(b.nasta, 'nästa kort står i skon medan rörelsens kort är i handen');
  assert.ok(mm(b.nasta.c, sko) < 1e-6, 'nästa kort står där standarden har kortet i skon');
});

test('every lifted motion that starts or ends at rest or ready at the shoe has its card where the standard has the shoe card', () => {
  const sko = kortetISkon(), dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lyfta = [...FINNS].filter(n => n.startsWith('lyft-')).map(lyft);
  assert.ok(lyfta.length > 50, 'de lyfta rörelserna finns');
  for (const {namn, rorelse: m} of lyfta) for (const [vid, kort] of [['borjan', m.frames[0].card], ['slut', m.frames[m.frames.length - 1].card]] as const) {
    // (en giv, och en svans hem till skon eller direkt hem till vilan, slutar med sitt kort på platsen)
    const ankare = ankaret(m, vid).namn; if ((ankare !== 'A1' && ankare !== 'A2.3') || (vid === 'slut' && m.to)) continue;
    assert.ok(mm(kort.c, sko.c) < 1, `${namn} ${vid} (${ankare}): kortet ligger ${mm(kort.c, sko.c).toFixed(2)} mm från standardens kort i skon`);
    assert.ok(Math.abs(dot(kort.l, sko.l)) > 0.999 && dot(kort.n, sko.n) > 0.999, `${namn} ${vid}: samma långsida och samma framsida som standardens kort`);
  }
});

/**
 * Två ritade kort i varandra, mätt på korten själva och inte med editorns regel för nästa kort: punkter över hela det ena
 * kortets yta (7 x 9) sedda från det andra. Ligger några av dem innanför det andra kortets yta på båda sidor om dess plan
 * skär korten genom varandra; ligger någon närmare planet än kortets tjocklek ligger de i varandra: ett kort ritas som två
 * ytor en tjocklek isär (scen.ts), så ett kort som ligger på ett annat har mitten en tjocklek över dess, och närmare än så
 * går ytorna i varandra (dockan/verktyg/lyft/kortet.ts kortetsHojd lägger det en tjocklek och lite luft över).
 */
function iVarandra(a: Card, b: Card): boolean {
  if (mm(a.c, b.c) > Math.hypot(CARD.width, CARD.height) * 1000) return false;
  const v = (p: number[], q: number[]) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const enhet = (p: number[]) => { const l = Math.hypot(p[0], p[1], p[2]); return p.map(x => x / l); }, kryss = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const axlar = (k: Card) => { const l = enhet(k.l), n = enhet(k.n); return {c: k.c, x: kryss(n, l), l, n}; }; // (som scen.ts kortLage: x tvärs, l längs långsidan, n ut ur framsidan)
  const sett = (p: Card, q: Card) => { const P = axlar(p), Q = axlar(q), d: number[] = [];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const u = (i / 6 - 0.5) * CARD.width, w = (j / 8 - 0.5) * CARD.height, r = v(P.c.map((c, k) => c + P.x[k] * u + P.l[k] * w), Q.c);
      if (Math.abs(dot(r, Q.x)) <= CARD.width / 2 && Math.abs(dot(r, Q.l)) <= CARD.height / 2) d.push(dot(r, Q.n)); }
    return d.length > 0 && (Math.min(...d) < 0 && Math.max(...d) > 0 || Math.min(...d.map(Math.abs)) < CARD.thickness); };
  return sett(a, b) || sett(b, a);
}
/**
 * Det första felet i bilderna editorn ritar av följden, 240 i sekunden: en tom sko (inget ritat kort inom 3 cm från
 * standardens kort i skon) eller två ritade kort i varandra, med tiden, rörelsen och dess egen ruta; null när inget finns.
 */
function forstaFelet(vad: string, f: Foljd): string | null {
  const sko = liveShoeCard().centre;
  for (let i = 0, n = Math.round(langd(f) * 240); i <= n; i++) {
    const t = i / 240, b = bilden(f, t), kort = [b.frame.card, ...(b.nasta ? [b.nasta] : []), ...b.lagda];
    if (!kort.some(k => mm(k.c, sko) < 30)) return `${vad}, ${t.toFixed(3)} s: skon är tom`;
    // (vilken rörelse som spelas, och dess egen ruta: i en sekvens rörelsen vars del tiden står i)
    const hittad = f.delar.findIndex(d => t < d.till - 1e-9), del = !f.sekvens ? 0 : hittad < 0 ? f.delar.length - 1 : hittad, rorelse = f.sekvens ? f.sekvens.rorelser[del] : vad, ruta = Math.floor(t * f.fps + 1e-9) - Math.round(f.delar[del].fran * f.fps);
    for (let x = 0; x < kort.length; x++) for (let y = x + 1; y < kort.length; y++) if (iVarandra(kort[x], kort[y])) return `${vad}, ${t.toFixed(3)} s (${rorelse}, ruta ${ruta}): två kort i varandra (${x} och ${y})`;
  }
  return null;
}
const samlingen = (docka: string) => FINNS.has(`samling-${docka}`) ? JSON.parse(readFileSync(new URL(`samling-${docka}.json`, DATA), 'utf8')) as Samling : null;
/** En dockas följd av rörelser (namnen efter lyft-<docka>-), som editorn spelar den, med hennes vägar till skon och hem att sätta in. */
const folj = (docka: string, namn: readonly string[]) => { const s = samlingen(docka); return sekvens(namn.map(x => lyft(`lyft-${docka}-${x}`)), ['till-skon', 'hem'].map(x => rorelseFor(docka, x, s)).map(lyft)); };
/** En ordnad runda (dockan/editor/ordnare.ts) som editorn spelar den. */
const rundan = (docka: string, text: string, kalla: string | null) => sekvens(ordna(handelserAv(text).handelser!, {docka, finns: FINNS, samling: samlingen(docka), kalla}).steg.map(s => lyft(s.rorelse)));
/** Utan källa är det samlingens förval; med en källa den källans givar, som knapparna Danilo och Frasse väljer dem. */
const KALLOR = [null, ...Object.keys(LIVE.dealer.styles)], med = (kalla: string | null) => kalla ? `, ${kalla}` : '';

test('at 240 pictures a second, through every lifted motion and every doll\'s whole sequence and round, with each source chosen and without, no two drawn cards cut through or lie in each other, and the shoe is never empty', () => {
  // (varje docka som har lyfta rörelser i dockan/rorelser, vilka dockor editorn än visar)
  const lyfta = [...FINNS].filter(n => n.startsWith('lyft-')).sort(), dockor = [...new Set(lyfta.map(n => n.split('-')[1]))], medSamling = dockor.filter(d => samlingen(d));
  const fall: [string, Foljd][] = [
    ...lyfta.map(n => [n, ensam(lyft(n).rorelse, 4)] as [string, Foljd]),
    ['båda halvorna hos Danilo', sekvens([lyft('lyft-grund-till-bytet-danilo'), lyft('lyft-grund-bytet-p4-danilo')])],
    ['med insatta vägar', sekvens(grund('vantan-danilo-1', 'p1-danilo', 'p4-danilo', 'p6-danilo', 'vantan-danilo-2'), grund('till-skon', 'hem'))],
    ...dockor.flatMap(d => KALLOR.map(k => [`hela sekvensen, ${d}${med(k)}`, folj(d, helaSekvensen(FINNS, d, samlingen(d), k))] as [string, Foljd])),
    // (en sekvens i adressens korta namn, som personen/ny_dealer.py --fran-vilan skriver den: plats 7 med och utan ett kort på
    // plats 6 före, dockan/editor/dockval.ts forbigangen)
    ...medSamling.flatMap(d => KALLOR.flatMap(k => [['p7'], ['p4', 'p7'], ['p6', 'p7'], ['p7', 'p6']].map(p => [`?sekvens=till-skon,${p.join()},hem, ${d}${med(k)}`, folj(d, sekvensensNamn(FINNS, d, ['till-skon', ...p, 'hem'], samlingen(d), k))] as [string, Foljd]))),
    // (en giv samlingen går förbi, efter ett första kort på var och en av de andra platserna än den den går över: där
    // ligger inget i dess väg, och där spelas den med sin källa vald)
    ...medSamling.flatMap(d => [1, 2, 3, 4, 5, 6, 7].flatMap(p => { const forbi = forbigangen(d, `p${p}`, samlingen(d)); if (!forbi) return [];
      return [1, 2, 3, 4, 5, 6, 7].filter(q => q !== p && q !== forbi.over).flatMap(q => KALLOR.flatMap(k => k && FINNS.has(`lyft-${d}-p${q}-${k}`) ? [[`${forbi.giv} efter p${q}-${k}`, folj(d, ['till-skon', `p${q}-${k}`, forbi.giv.slice(`lyft-${d}-`.length), 'hem'])] as [string, Foljd]] : [])); })),
    // (en ordnad runda, dockan/editor/ordnare.ts: ett kort till varje plats, med svansarna emellan och det lagda kortet kvar;
    // och plats 7 före plats 6. Ett andra kort till samma plats prövas i testet nedan.)
    ...medSamling.flatMap(d => KALLOR.flatMap(k => ['vila,1,2,3,4,5,6,7,vila', 'vila,7,6,vila'].map(text => [`runda ${text}, ${d}${med(k)}`, rundan(d, text, k)] as [string, Foljd]))),
    // Två kort var på två platser, med samlingens förval.
    ...medSamling.map(d => [`runda vila,4,6,4,6,vila, ${d}`, rundan(d, 'vila,4,6,4,6,vila', null)] as [string, Foljd]),
  ];
  for (const [vad, f] of fall) { const fel = forstaFelet(vad, f); assert.equal(fel, null, fel ?? ''); }
});

test('the opening round keeps every card above the other cards at 240 pictures a second for every doll and source', () => {
  for (const docka of ['grund', 'viktor', 'camila']) {
    const text = rundtext(oppningen(lyftaPlatser(FINNS, docka, samlingen(docka))));
    for (const kalla of KALLOR) {
      const fel = forstaFelet(`En runda, ${docka}${med(kalla)}`, rundan(docka, text, kalla));
      assert.equal(fel, null, fel ?? '');
    }
  }
});

test('the next card clears even the seventh card at seats two and three on its way from the shoe', () => {
  for (const plats of [2, 3]) for (const kalla of ['danilo', 'frasse']) {
    const text = ['vila', ...Array(7).fill(plats), 4, 'vila'].join(',');
    const fel = forstaFelet(text, rundan('grund', text, kalla));
    assert.equal(fel, null, fel ?? '');
  }
});

test('the held card and the fingertips rise together as the card folds flat on the stack', () => {
  const f = ensam(lyft('lyft-grund-p1c2-danilo').rorelse, 1);
  // Den tidigare genomskärningen låg mellan dessa rutor, mitt under högerhandens grepp.
  const a = f.frames[41], b = f.frames[42], k = 3 / 8;
  const {frame} = bilden(f, (41 + k) / f.fps);
  const flytt = (y: number, start: number, end: number) => y - (start + (end - start) * k);
  const lyftHojd = flytt(frame.card.c[1], a.card.c[1], b.card.c[1]);
  assert.ok(lyftHojd > 0.0003, 'kortet bärs över höjden för en rät linje mellan kortens mittpunkter');
  assert.ok(Math.abs(flytt(frame.R.w[1], a.R.w[1], b.R.w[1]) - lyftHojd) < 1e-10);
  for (const [j, p] of frame.R.p.entries()) assert.ok(Math.abs(flytt(p[1], a.R.p[j][1], b.R.p[j][1]) - lyftHojd) < 1e-10);
});

// Vägen direkt hem till vilan (HEM-TILL-VILAN): given lämnas i svansens ruta, svansen bär det givna kortet i sina egna rutor
// till vilan, och sedan ligger det kvar på platsen medan dockan vilar; nästa kort står i skon hela tiden.
test('the hand directly home to rest after a card: the given card lies on its seat once in every frame, and the next card stands in the shoe', () => {
  const f = sekvens(grund('p6-danilo', 'hem-till-vilan-p6-danilo', 'vila-danilo-1')), plats = lyft('lyft-grund-p6-danilo').rorelse.frames.at(-1)!.card.c, ruta = f.sekvens!.klipp[0];
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0, 0]);
  assert.ok(!f.sekvens!.borjar.includes(i + 1), 'det redan lagda kortet byts inte i skarven till rättningen');
  assert.ok(mm(f.frames[i + 1].card.c, f.frames[i].card.c) < 1, 'ansatsen följer faktiskt läge på kortet'); assert.deepEqual(f.sekvens!.broar, []); assert.ok(Number.isInteger(ruta), 'given lämnas i svansens ruta');
  for (let i = ruta!; i < f.frames.length; i++) { const b = bilden(f, i / f.fps), pa = [b.frame.card, ...b.lagda].filter(k => mm(k.c, plats) < 0.01).length; assert.equal(pa, 1, `ruta ${i}: exakt ett kort på platsen`); }
  const fel = forstaFelet('p6, direkt hem till vilan, vilan', f); assert.equal(fel, null, fel ?? '');
});

test('a sequence without the way to the shoe and home is not accepted silently: the one way that fits is put in and named', () => {
  const utan = grund('vantan-danilo-1', 'p1-danilo', 'p4-danilo', 'p6-danilo', 'vantan-danilo-2');
  assert.throws(() => sekvens(utan), (e: Error) => /lyft-grund-vantan-danilo-1 slutar i vilan \(A1\), men lyft-grund-p1-danilo börjar i redo vid skon \(A2\.3\)/.test(e.message), 'utan vägar att sätta in stannar det');
  const f = sekvens(utan, grund('till-skon', 'hem'));
  assert.deepEqual(f.sekvens!.rorelser, ['vantan-danilo-1', 'till-skon', 'p1-danilo', 'p4-danilo', 'p6-danilo', 'hem', 'vantan-danilo-2'].map(x => `lyft-grund-${x}`));
  assert.deepEqual(f.sekvens!.broar, [{namn: 'lyft-grund-till-skon', efter: 'lyft-grund-vantan-danilo-1', fore: 'lyft-grund-p1-danilo'}, {namn: 'lyft-grund-hem', efter: 'lyft-grund-p6-danilo', fore: 'lyft-grund-vantan-danilo-2'}]);
  assert.ok(f.delar.filter(d => d.namn.endsWith('(insatt)')).length === 2, 'de insatta vägarna säger det i delens namn');
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0, 0, 0, 0, 0, 0]);
});

test('the same sequence with the way to the shoe and home written out joins with 0 mm, and nothing is put in', () => {
  const f = sekvens(grund('vantan-danilo-1', 'till-skon', 'p1-danilo', 'p4-danilo', 'p6-danilo', 'hem', 'vantan-danilo-2'), grund('till-skon', 'hem'));
  assert.deepEqual(f.sekvens!.broar, []);
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0, 0, 0, 0, 0, 0]);
  // (korten: ett lagt per giv, och ett nytt kort i skon i rörelsen efter varje giv; inte där kortet redan står i skon)
  assert.equal(f.sekvens!.lagda.length, 3);
  assert.equal(f.sekvens!.borjar.length, 3, 'ett nytt kort i skon efter var och en av de tre givarna');
});

test('two halves of a deal meet in the handover only within the same source: Danilo to Frasse is refused, with both named', () => {
  const broar = [lyft('lyft-grund-till-skon'), lyft('lyft-grund-hem')];
  assert.throws(() => sekvens([lyft('lyft-grund-till-bytet-danilo'), lyft('lyft-grund-bytet-p4-frasse')], broar),
    (e: Error) => /lyft-grund-till-bytet-danilo slutar i handbytet \(A2M\) hos Danilo, men lyft-grund-bytet-p4-frasse börjar i handbytet \(A2M\) hos Frasse/.test(e.message) && /samma källa/.test(e.message));
  const f = sekvens([lyft('lyft-grund-till-bytet-danilo'), lyft('lyft-grund-bytet-p4-danilo')], broar);
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0], 'samma källa möts i handbytet');
  assert.deepEqual(f.sekvens!.borjar, [], 'kortet är i handen i handbytet: det hoppar inte till skon');
});
