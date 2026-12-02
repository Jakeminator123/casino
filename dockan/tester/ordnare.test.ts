// Skyddar: kontraktet mellan ordnaren (dockan/editor/ordnare.ts), rörelserna (dockan/rorelser/) och editorns sekvens
// (dockan/editor/rorelse.ts). Jakob 2026-11-30: "Alla sekvenser i rörelseschemat ska kunna gå ihop och allt börjar och
// slutar i A1." En ordnad runda är en kedja: varje steg börjar i det ankare, och i den ruta, där det förra slutade, för
// grunddockan och för varje persons docka; en giv följd av sin svans lämnas i rutan där handen lämnar kortet, också när
// svansen går direkt hem till vilan efter rundans sista kort; och det rundan
// ber om som inte finns sägs (saknas), i stället för att hoppas över tyst eller stoppa rundan. Samma händelser och samma frö
// ger samma lista, och i vilan spelas de korta slingorna i samlingens skrivna ordning, samma väg som ett klick i listan Alla
// rörelser. Rutnumren läses ur rörelserna, så att testet står sig när de byggs om. Läser bara det som finns i dockan/rorelser/.
//   node --test dockan/tester/ordnare.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {CARD} from '../../standarden/space.ts';
import {RUNDA_MEST, handelserAv, oppningen, ordna, rundansSekvens, rundtext, type Handelse, type Runda} from '../editor/ordnare.ts';
import {ankaret, bilden, ensam, klippFor, kortetISkon, sekvens, type Frame, type Motion, type Namngiven} from '../editor/rorelse.ts';
import {dockorna, rorelsensOrd, slingaEfter, vilordning, type Samling} from '../editor/dockval.ts';
import {nastaSlinga} from '../editor/schemat.ts';

const DATA = new URL('../rorelser/', import.meta.url);
const FINNS = new Set(readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));
const last = new Map<string, Motion>();
const las = (namn: string): Motion => last.get(namn) ?? (last.set(namn, JSON.parse(readFileSync(new URL(`${namn}.json`, DATA), 'utf8')) as Motion), last.get(namn)!);
const samlingen = (docka: string) => JSON.parse(readFileSync(new URL(`samling-${docka}.json`, DATA), 'utf8')) as Samling;
/** Dockorna som har en samling: grunddockan och varje persons docka. */
const DOCKOR = dockorna().filter(d => FINNS.has(`samling-${d}`));
const mm = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000;
const utanKort = (f: Frame) => ({...f, card: null});
const runda = (docka: string, text: string, o: {kalla?: string; fro?: number; finns?: ReadonlySet<string>} = {}): Runda => { const h = handelserAv(text); assert.equal(h.fel, null, text); return ordna(h.handelser!, {docka, finns: o.finns ?? FINNS, samling: samlingen(docka), kalla: o.kalla, fro: o.fro}); };
const ALLA = rundtext(oppningen([1, 2, 3, 4, 5, 6, 7]));
/** Rutan där svansen `svans` tar vid i sin hela giv (made.svans.ruta), som bygget skrev den. */
const svansensRuta = (svans: string) => las(svans).made!.svans!.ruta;

/**
 * Kedjan: stegen hänger ihop som ordnaren säger dem, filerna säger samma ankare, rutorna möts tal för tal, och editorns
 * sekvens spelar listan utan att sätta in något och utan hopp.
 */
function kedjanHaller(r: Runda, vad: string) {
  assert.ok(r.steg.length > 0, `${vad}: rundan har steg`);
  assert.equal(r.steg[0].fran.namn, 'A1', `${vad}: rundan börjar i vilan`); assert.equal(r.steg.at(-1)!.till.namn, 'A1', `${vad}: rundan slutar i vilan`);
  const sko = kortetISkon(), rorelser: Namngiven[] = r.steg.map(s => { assert.ok(FINNS.has(s.rorelse), `${vad}: ${s.rorelse} finns`); return {namn: s.rorelse, rorelse: las(s.rorelse)}; });
  r.steg.forEach((s, i) => {
    const m = rorelser[i].rorelse, nasta = r.steg[i + 1], har = `${vad}, steg ${i + 1} (${s.rorelse})`;
    assert.ok(s.varfor.length > 10, `${har}: steget säger varför det valdes`);
    assert.deepEqual(ankaret(m, 'borjan'), s.fran, `${har}: filen börjar i ankaret ordnaren säger`);
    if (s.tillRuta === null) assert.deepEqual(ankaret(m, 'slut'), s.till, `${har}: filen slutar i ankaret ordnaren säger`);
    else { assert.ok(nasta, `${har}: en giv som lämnas för en svans följs av svansen`);
      assert.equal(klippFor(rorelser[i], rorelser[i + 1]), s.tillRuta, `${har}: svansen tar vid i rutan ordnaren säger`);
      assert.match(s.till.namn!, /^A3P[1-7]C[1-7]$/, `${har}: given lämnas där kortet har landat`); assert.ok(s.tillRuta >= m.rests, `${har}: kortet ligger när given lämnas`); }
    if (!nasta) return;
    assert.deepEqual(nasta.fran, s.till, `${har}: nästa steg börjar i ankaret där det här slutar`);
    // (rutorna: den sista som spelas och nästa stegs första är samma ställning, tal för tal; kortet är samma kort, eller ett nytt i skon)
    const sist = m.frames[s.tillRuta ?? m.frames.length - 1], forst = rorelser[i + 1].rorelse.frames[0];
    assert.deepEqual(utanKort(forst), utanKort(sist), `${har}: nästa stegs första ruta är den här sista`);
    if (mm(forst.card.c, sist.card.c) > 0.001) assert.ok(mm(forst.card.c, sko.c) < 1, `${har}: där kortet byts står nästa kort i skon`);
  });
  const f = sekvens(rorelser, []);   // (inga vägar att sätta in: listan ska gå ihop som den är)
  assert.deepEqual(f.sekvens!.broar, [], `${vad}: ingen väg sätts in`);
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), r.steg.slice(1).map(() => 0), `${vad}: varje skarv är 0 mm`);
  assert.deepEqual(f.sekvens!.klipp, r.steg.map(s => s.tillRuta), `${vad}: sekvensen lämnar givarna i rutorna ordnaren säger`);
  assert.equal(f.delar.length, r.steg.length, `${vad}: en del per steg`);
  // Korten på bordet, ruta för ruta: ett lagt kort ligger kvar, aldrig två på samma ställe, och ett i taget kommer till.
  // (samma ställe: mitt mot mitt inom 5 mm längs filten. Två lagda kort ligger aldrig så, på vilken höjd de än är, så att
  // ett kort som ritas två gånger fälls. Kortet som ges får komma dit bara ovanpå det lagda, mitten minst en korttjocklek
  // över dess (kortet.ts kortetsHojd): det glider efter planet på sin egen höjd, och kort 3 till plats 1 hos Danilo faller
  // plant 3,5 mm från kort 1:s mitt, 1,0 mm över det. Att korten inte går i varandra prövar kort-pa-kort.test.ts.)
  const langsFilten = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]) * 1000;
  let lagda = 0;
  for (let i = 0; i < f.frames.length; i++) { const b = bilden(f, i / f.fps), k = b.frame.card;
    assert.ok(b.lagda.length === lagda || b.lagda.length === lagda + 1, `${vad}, ruta ${i}: ${b.lagda.length} lagda kort efter ${lagda}`); lagda = b.lagda.length;
    b.lagda.forEach((l, x) => {
      assert.ok(langsFilten(k.c, l.c) > 5 || k.c[1] - l.c[1] >= CARD.thickness, `${vad}, ruta ${i}: två kort ritas på samma ställe (kortet som ges är inte ovanpå det lagda)`);
      for (const m of b.lagda.slice(x + 1)) assert.ok(langsFilten(l.c, m.c) > 5, `${vad}, ruta ${i}: två kort ritas på samma ställe (två lagda)`); }); }
  // (slutar rundan med svansen direkt hem till vilan ligger det sista kortet i rörelsens egna rutor, på sin plats, och nästa
  // kort står i skon)
  const sist = bilden(f, (f.frames.length - 1) / f.fps), sistaRorelsen = rorelser.at(-1)!.rorelse;
  const egetLagt = sist.nasta && sistaRorelsen.rests === 0 && [sistaRorelsen.to ?? []].flat().length ? 1 : 0;
  assert.equal(lagda + egetLagt, r.kort, `${vad}: alla rundans kort ligger på bordet när den är slut`);
  return f;
}

test('kedjan håller: varje steg i en ordnad runda börjar i det ankare och den ruta där det förra slutade, för grunddockan och varje persons docka', () => {
  assert.ok(DOCKOR.length >= 2, 'grunddockan och minst en persons docka har en samling');
  for (const docka of DOCKOR) {
    kedjanHaller(runda(docka, 'vila,4,6,d,4,6,d,vila'), `${docka}, plats 4 och 6`);
    kedjanHaller(runda(docka, ALLA, {fro: 3}), `${docka}, alla sju platserna`);
    kedjanHaller(runda(docka, ALLA, {kalla: 'frasse'}), `${docka}, alla sju från Frasse`);
    // (ett tredje kort, en paus mitt i, en vila mitt i, och en runda utan vila i ändarna)
    kedjanHaller(runda(docka, '4,6,4,6,4,paus,6,vila,1,1'), `${docka}, med tredje kort, paus och vila`);
  }
});

test('mönstret: direkt till nästa handbyte när nästa kort följer från samma källa, lugnt hem till skon före en paus och en annan källa, och direkt hem till vilan före en vila och efter rundans sista kort', () => {
  const svansar = (r: Runda) => r.steg.filter(s => s.vad === 'svans').map(s => /-hem-till-(skon|bytet|vilan)-/.exec(s.rorelse)![1]);
  const r = runda('grund', 'vila,4,6,4,6,vila');
  assert.deepEqual(rundansSekvens(r), ['vila-danilo-1', 'till-skon', 'p4-danilo', 'hem-till-bytet-p4-danilo', 'bytet-p6-danilo', 'hem-till-bytet-p6-danilo', 'bytet-p4c2-danilo', 'hem-till-bytet-p4c2-danilo', 'bytet-p6c2-danilo', 'hem-till-vilan-p6c2-danilo', 'vila-frasse-1']);
  assert.equal(r.kort, 4); assert.ok(!rundansSekvens(r).includes('hem'), 'handen går inte över skon hem');
  // (efter vilan-svansen står dockan i vilan: nästa steg är vilan själv, och vägen över skon hem läggs inte till)
  const sist = r.steg.findIndex(s => s.rorelse === 'lyft-grund-hem-till-vilan-p6c2-danilo'); assert.equal(r.steg[sist].till.namn, 'A1'); assert.equal(r.steg[sist + 1].vad, 'vila');
  // (efter direkt spelas nästa kort från handbytet, hos samma källa)
  r.steg.forEach((s, i) => { if (s.till.namn === 'A2M') { assert.equal(r.steg[i + 1].vad, 'kort'); assert.match(r.steg[i + 1].rorelse, new RegExp(`^lyft-grund-bytet-p\\d(?:c\\d)?-${s.till.kalla}$`)); } });
  assert.deepEqual(svansar(runda('grund', '4,paus,6')), ['skon', 'vilan'], 'före en paus går handen hem till skon, efter rundans sista kort hem till vilan');
  assert.deepEqual(svansar(runda('grund', '4,vila,6,vila')), ['vilan', 'vilan'], 'före en vila går handen direkt hem till vilan');
  // (första kortet till plats 7 är Frasses i samlingen: före och efter det går handen hem, eftersom handbytet är ett per källa)
  const sju = runda('grund', '6,7,1');
  assert.deepEqual(sju.steg.filter(s => s.vad === 'kort').map(s => s.rorelse), ['lyft-grund-p6-danilo', 'lyft-grund-p7-frasse', 'lyft-grund-p1-danilo']);
  assert.deepEqual(svansar(sju), ['skon', 'skon', 'vilan']); assert.match(sju.steg[2].varfor, /annan källa/);
  assert.deepEqual(svansar(runda('grund', '6,7,1', {kalla: 'frasse'})), ['bytet', 'bytet', 'vilan'], 'med en källa för hela rundan går handen direkt');
  // (med Danilo vald och ett kort på plats 6 är första kortet till plats 7 ändå Frasses: Danilos giv dit vänder kortet genom
  // kortet som ligger på plats 6, och samlingen går förbi den där; steget säger varför, och handen går hem före och efter)
  const danilo = runda('grund', '6,7,1', {kalla: 'danilo'}), sjuan = danilo.steg.find(s => s.vad === 'kort' && /-p7-/.test(s.rorelse))!;
  assert.deepEqual(danilo.steg.filter(s => s.vad === 'kort').map(s => s.rorelse), ['lyft-grund-p6-danilo', 'lyft-grund-p7-frasse', 'lyft-grund-p1-danilo']);
  assert.match(sjuan.varfor, /Danilos giv dit spelas inte när ett kort ligger på plats 6: .*genom ett kort som ligger på plats 6/); assert.doesNotMatch(sjuan.varfor, /har ingen giv dit/);
  assert.deepEqual(svansar(danilo), ['skon', 'skon', 'vilan']); kedjanHaller(danilo, 'sex, sju och ett med Danilo vald');
  // (utan kort på plats 6 när kortet till plats 7 ges, också när plats 6 får sitt efteråt: Danilos egen giv dit, hel från
  // skon eller dess andra halva från handbytet, dit handen gick direkt från kortet till plats 4)
  for (const text of ['7,1', '4,7', '7,6']) {
    const r = runda('grund', text, {kalla: 'danilo'}), forsta7 = r.steg.find(s => s.vad === 'kort' && /-p7-/.test(s.rorelse))!;
    assert.match(forsta7.rorelse, /^lyft-grund-(?:bytet-)?p7-danilo$/, text); assert.doesNotMatch(forsta7.varfor, /spelas inte/, text); kedjanHaller(r, `${text} med Danilo vald`);
  }
  // (en svans vald vid namn går före mönstret: grunden är givens egen fil, spelad till sitt slut)
  const vald = ordna([{slag: 'kort', till: 4, svans: 'grund'}, {slag: 'kort', till: 6}], {docka: 'grund', finns: FINNS, samling: samlingen('grund')});
  assert.deepEqual(vald.steg.map(s => [s.rorelse, s.tillRuta]), [['lyft-grund-till-skon', null], ['lyft-grund-p4-danilo', null], ['lyft-grund-p6-danilo', svansensRuta('lyft-grund-hem-till-vilan-p6-danilo')], ['lyft-grund-hem-till-vilan-p6-danilo', null]]);
  assert.match(vald.steg[1].varfor, /grundens väg/); kedjanHaller(vald, 'grunden vald vid namn');
});

test('kort 3–7 lämnar sin andra halva i rätt ruta direkt till nästa handbyte eller hem till vilan', () => {
  for (const docka of DOCKOR) {
    const samling = samlingen(docka);
    for (let plats = 1; plats <= 7; plats++) for (let nr = 3; nr <= 7; nr++) {
      const id = `P${plats}.C${nr}`, kalla = samling.rader![id].kalla!;
      const post = samling.svansar!.kortplatser![id][kalla];
      assert.equal(post.giv, post.bytet);
      assert.equal(post.ruta, post.rutaIBytet);
      const halva = las(post.bytet), rutan = halva.frames[post.ruta];
      const kort: Handelse = {slag: 'kort', till: plats, kort: nr, kalla};
      for (const [slag, efter] of [['vilan', []], ['direkt', [{slag:'kort', till:4, kort:1, kalla}]]] as const) {
        const vald = post[slag]!.rorelse;
        const motion = las(vald);
        assert.equal(klippFor({namn: post.bytet, rorelse: halva}, {namn: vald, rorelse: motion}), post.ruta);
        assert.deepEqual(utanKort(motion.frames[0]), utanKort(rutan));
        assert.deepEqual(slag === 'vilan' ? motion.frames[0].card : motion.lagt?.card, rutan.card);
        const plan = ordna([kort, ...efter], {docka, finns: FINNS, samling});
        assert.deepEqual(plan.saknas, [], `${docka} ${id} ${slag}`);
        assert.equal(plan.steg.find(s => s.handelse === 0 && s.vad === 'kort')?.tillRuta, post.ruta);
        assert.equal(plan.steg.find(s => s.handelse === 0 && s.vad === 'svans')?.rorelse, vald);
        assert.match(rorelsensOrd(vald), new RegExp(`kortet till plats ${plats}`));
      }
    }
  }
  const vidare = runda('grund', '4,4,4,6');
  assert.deepEqual(rundansSekvens(vidare).slice(-4), ['bytet-p4c3-danilo', 'hem-till-bytet-p4c3-danilo', 'bytet-p6-danilo', 'hem-till-vilan-p6-danilo']);
  kedjanHaller(vidare, 'direkt vidare efter tredje kortet');
  const tillVila = runda('grund', '4,4,paus,4');
  assert.deepEqual(rundansSekvens(tillVila).slice(-3), ['till-bytet-danilo', 'bytet-p4c3-danilo', 'hem-till-vilan-p4c3-danilo']);
  kedjanHaller(tillVila, 'direkt vila efter tredje kortet');
});

test('det som saknas sägs: dealerns kort och en rörelse dockan inte har, utan att rundan kraschar eller hoppar över det tyst', () => {
  const r = ordna(handelserAv('vila,4,6,d,4,6,d,vila').handelser!, {docka: 'grund', finns: FINNS, samling: {...samlingen('grund'), moment: []}});
  assert.deepEqual(r.saknas.filter(x => /Dealerns/.test(x.vad)).map(x => [x.handelse, x.vad]), [[3, 'Dealerns första kort: rörelsen är inte byggd än.'], [6, 'Dealerns andra kort: rörelsen är inte byggd än.']]);
  assert.ok(r.steg.every(s => s.handelse !== 3 && s.handelse !== 6), 'inget steg spelas för dealerns kort');
  assert.match(r.steg.find(s => s.handelse === 2 && s.vad === 'svans')!.varfor, /en händelse däremellan saknas/, 'steget före säger att något hoppas över');
  assert.ok(!r.saknas.some(x => /direkt hem till vilan/.test(x.vad)), 'vägen direkt hem till vilan finns: ingen rad säger att den saknas');
  // En runda som pekar på något som saknas: utan svansen direkt går handen hem, utan vägen hem sägs det, och en docka utan rörelser ger en tom runda.
  const utan = (...bort: string[]) => new Set([...FINNS].filter(n => !bort.includes(n)));
  const utanDirekt = runda('grund', '4,6', {finns: utan('lyft-grund-hem-till-bytet-p4-danilo')});
  assert.deepEqual(rundansSekvens(utanDirekt), ['till-skon', 'p4-danilo', 'hem-till-skon-p4-danilo', 'p6-danilo', 'hem-till-vilan-p6-danilo']); kedjanHaller(utanDirekt, 'utan svansen direkt');
  // (utan vägen direkt hem till vilan går handen hem över skon, och det sägs)
  const utanVilan = runda('grund', '4,6', {finns: utan('lyft-grund-hem-till-vilan-p6-danilo')});
  assert.deepEqual(rundansSekvens(utanVilan).slice(-2), ['hem-till-skon-p6-danilo', 'hem']); kedjanHaller(utanVilan, 'utan vägen direkt hem till vilan');
  assert.ok(utanVilan.saknas.some(x => /direkt hem till vilan/.test(x.vad)), 'utan filen sägs att vägen direkt hem till vilan saknas');
  const utanHalva = runda('grund', '4,6', {finns: utan('lyft-grund-bytet-p6-danilo')}); assert.equal(utanHalva.steg[2].rorelse, 'lyft-grund-hem-till-skon-p4-danilo', 'utan nästa korts halva från handbytet går handen hem'); kedjanHaller(utanHalva, 'utan halvan');
  const utanSvansar = runda('grund', '4,6', {finns: utan('lyft-grund-hem-till-bytet-p4-danilo', 'lyft-grund-hem-till-skon-p4-danilo')});
  assert.deepEqual(rundansSekvens(utanSvansar).slice(0, 3), ['till-skon', 'p4-danilo', 'p6-danilo']); assert.match(utanSvansar.steg[1].varfor, /grundens väg/); kedjanHaller(utanSvansar, 'utan svansar');
  const utanGiv = runda('grund', '4,6', {finns: utan('lyft-grund-p6-danilo')});
  assert.deepEqual(utanGiv.saknas.filter(x => x.handelse === 1).map(x => x.vad), ['Första kortet till plats 6: Grunddockan har inte den given än.']); assert.equal(utanGiv.kort, 1); kedjanHaller(utanGiv, 'utan given till plats 6');
  const utanHem = runda('grund', '4', {finns: utan('lyft-grund-hem', 'lyft-grund-hem-till-vilan-p4-danilo')}); assert.ok(utanHem.saknas.some(x => /Vägen från skon hem till vilan/.test(x.vad)));
  assert.deepEqual(runda('grund', '4', {finns: utan('lyft-grund-hem')}).saknas, [], 'direkt hem till vilan behöver inte vägen över skon');
  const tom = runda('grund', ALLA, {finns: new Set()}); assert.deepEqual(tom.steg, []); assert.equal(tom.kort, 0); assert.equal(tom.saknas.length, 18, 'varje händelse som inte går att spela sägs');
  // (händelser som inte finns: en plats utanför bordet, ett åttonde kort, ett okänt slag)
  const fel = ordna([{slag: 'kort', till: 9}, {slag: 'kort', till: 4, kort: 8}, {slag: 'marker'} as unknown as Handelse, {slag: 'kort', till: 4}], {docka: 'grund', finns: FINNS, samling: samlingen('grund')});
  assert.deepEqual(fel.saknas.map(x => x.handelse).slice(0, 3), [0, 1, 2]); assert.equal(fel.kort, 1); kedjanHaller(fel, 'med händelser som inte finns');
});

test('dealerns två kort och pausen spelas ur samlingen när de finns', () => {
  const moment = [
    {id: 'GIV-EGET', fil: 'lyft-grund-dealerkort-1', fran: 'A2.3', till: 'A3DC1', kort: 1},
    {id: 'TILL-VILAN', fil: 'lyft-grund-dealerkort-1-hem', fran: 'A3DC1', till: 'A1'},
    {id: 'GIV-EGET', fil: 'lyft-grund-dealerkort-2', fran: 'A2.3', till: 'A2.3', kort: 2},
    {id: 'REDO-GRUND', fil: 'lyft-grund-vanta-vid-skon', fran: 'A2.3', till: 'A2.3'},
  ];
  const finns = new Set([...FINNS, ...moment.map(m => m.fil)]);
  const r = ordna(handelserAv('4,d,6,d,paus').handelser!, {docka: 'grund', finns, samling: {...samlingen('grund'), moment}});
  assert.equal(r.kort, 4); assert.deepEqual(r.saknas, []);
  assert.deepEqual(r.steg.filter(s => moment.some(m => m.fil === s.rorelse)).map(s => s.rorelse), moment.map(m => m.fil));
  for (let i = 1; i < r.steg.length; i++) assert.deepEqual(r.steg[i].fran, r.steg[i - 1].till);
  assert.equal(r.steg.at(-1)?.till.namn, 'A1');
});

test('dealern fortsätter från sitt första kort till skon under given och går hem när given är slut', () => {
  for (const docka of DOCKOR) {
    const egen = 'lyft-'+docka+'-fler-danilo-dealern-kort-1';
    const vidSkon = 'lyft-'+docka+'-eget-c1-hem-danilo';
    const vidVilan = 'lyft-'+docka+'-fler-danilo-hem-a3d-a1';
    for (const [tur, tillbaka] of [['d,4',vidSkon],['d,paus',vidSkon],['d,vila',vidVilan],['d',vidVilan]]) {
      const r = runda(docka,tur);
      const i = r.steg.findIndex(s=>s.rorelse===egen);
      assert.ok(i >= 0);
      assert.equal(r.steg[i+1].rorelse,tillbaka);
      kedjanHaller(r,docka+' '+tur);
    }
  }
});

test('vilan och fröet: slingorna spelas i samlingens skrivna ordning, samma väg som ett klick i listan; fröet säger bara var varvet börjar, och utan frö slumpas ingenting', () => {
  const text = 'vila,4,vila,6,vila,4,vila', vilor = (r: Runda) => r.steg.filter(s => s.vad === 'vila').map(s => s.rorelse);
  for (const docka of DOCKOR) {
    const samling = samlingen(docka), ordning = vilordning(docka, samling), n = ordning.length;
    assert.ok(n >= 6 && ordning.every(x => FINNS.has(x)), `${docka}: samlingen säger ordningen, och slingorna finns`);
    ordning.forEach((x, i) => assert.notEqual(x, ordning[(i + 1) % n], `${docka}: ordningen har aldrig samma slinga två gånger i rad, varvet runt`));
    // (utan frö: från ordningens första, en slinga per vila, och varvet börjar om efter den sista)
    assert.deepEqual(vilor(runda(docka, text)), ordning.slice(0, 4));
    const varv = vilor(runda(docka, Array(n + 1).fill('vila').join(','))); assert.deepEqual(varv.slice(0, n), ordning); assert.equal(varv[n], ordning[0]);
    // (med frö: samma ordning, från en annan plats i varvet)
    const borjan = new Set<number>();
    for (let fro = 1; fro <= 40; fro++) { const v = vilor(runda(docka, text, {fro})), s = ordning.findIndex((_, i) => v.every((x, k) => x === ordning[(i + k) % n]));
      assert.ok(s >= 0, `${docka}, frö ${fro}: slingorna följer samlingens ordning`); borjan.add(s); v.forEach((x, i) => assert.ok(!i || x !== v[i - 1], `${docka}, frö ${fro}: ${x} två gånger i rad`)); }
    assert.ok(borjan.size > 3, `${docka}: olika frön börjar på olika platser i varvet`);
    // (en väg till nästa slinga: klick efter klick i listan Alla rörelser ger samma slingor som rundans första vilor)
    const filer = [...new Set(ordning)], klick: string[] = []; for (let i = 0; i < filer.length; i++) klick.push(nastaSlinga(filer, klick.slice(-1), docka, samling)!);
    assert.deepEqual(klick, vilor(runda(docka, Array(filer.length).fill('vila').join(','))), `${docka}: listans klick och rundans vilor är samma`);
  }
  assert.deepEqual(slingaEfter(['a', 'b', 'c'], -1), {rorelse: 'a', plats: 0}); assert.deepEqual(slingaEfter(['a', 'b', 'c'], 2), {rorelse: 'a', plats: 0}); assert.equal(slingaEfter([], -1), null);
  for (const fro of [1, 2, 3, 77, 123456]) assert.deepEqual(runda('grund', text, {fro}), runda('grund', text, {fro}), `frö ${fro}`);
  assert.deepEqual(runda('grund', text), runda('grund', text)); assert.equal(runda('grund', text).fro, null);
  // (en docka utan slingor vilar i samlingens förvalda väntor, i tur och ordning)
  const utanSlingor = ordna(handelserAv('vila,vila,vila').handelser!, {docka: 'grund', finns: FINNS, samling: {...samlingen('grund'), vila: undefined}});
  assert.deepEqual(vilor(utanSlingor), ['lyft-grund-vantan-danilo-1', 'lyft-grund-vantan-frasse-1', 'lyft-grund-vantan-danilo-1']);
  // (fröet rör bara vilan: korten och vägarna efter dem följer av rundan)
  const utanVila = (r: Runda) => r.steg.filter(s => s.vad !== 'vila').map(s => s.rorelse);
  assert.deepEqual(utanVila(runda('grund', ALLA, {fro: 5})), utanVila(runda('grund', ALLA)));
  const kod = readFileSync(fileURLToPath(new URL('../editor/ordnare.ts', import.meta.url)), 'utf8');
  assert.doesNotMatch(kod, /Math\.random|randomInt|crypto|Date\.|readFile|fetch\(/, 'ordnaren slumpar inte utan frö och läser ingenting själv');
  assert.doesNotMatch(kod, /\.sort\(|vila\?\.ordning/, 'ordnaren har ingen egen ordning för slingorna: den frågar dockval.ts');
});

test('rundan i adressens ord: mottagarna i ordning, d för dealern, paus och vila; ett ord som inte är något av dem sägs', () => {
  assert.equal(rundtext(oppningen([6, 4])), 'vila,4,6,d,4,6,d,vila', 'öppningen: närmast skon först, dealern sist i varje varv');
  const h = handelserAv('Vila, 4,6,D,paus'); assert.deepEqual(h.handelser, [{slag: 'vila'}, {slag: 'kort', till: 4}, {slag: 'kort', till: 6}, {slag: 'kort', till: 'D'}, {slag: 'paus'}]);
  assert.equal(rundtext(h.handelser!), 'vila,4,6,d,paus');
  assert.match(handelserAv('4,8').fel!, /”8” är inget av dem/); assert.match(handelserAv('').fel!, /mellan 1 och/); assert.match(handelserAv(Array(RUNDA_MEST + 1).fill('4').join(',')).fel!, /mellan 1 och/);
  // (den längsta rundan en adress tar ryms i en tagning, högst 80 rörelser: som mest fem per kort när dealern vilar efter
  // varje, för ett tredje kort (till skon, källans väg till handbytet, halvan, hem och vilan); kort 1 och 2 går direkt hem
  // till vilan, fyra steg (till skon, kortet, svansen och vilan). Här är två av de sexton korten tredje kort)
  const langst = runda('grund', Array.from({length: RUNDA_MEST}, (_, i) => i % 2 ? 'vila' : String(1 + (i / 2) % 7)).join(','));
  assert.equal(langst.steg.length, 14 * 4 + 2 * 5); assert.ok(RUNDA_MEST / 2 * 5 <= 80); kedjanHaller(langst, 'den längsta rundan');
});

test('en svans ensam visar det givna kortet och heter som det den är, och en svans spelas bara efter sin egen giv', () => {
  const direkt = las('lyft-grund-hem-till-bytet-p4-danilo'), vridning = las('lyft-grund-hem-till-skon-p4-danilo'), giv = las('lyft-grund-p4-danilo'), plats = giv.frames.at(-1)!.card.c;
  const d = ensam(direkt, 4), v = ensam(vridning, 4);
  assert.deepEqual(d.delar.map(x => x.namn), ['Handen direkt till nästa kort']); assert.deepEqual(v.delar.map(x => x.namn), ['Handen lugnt hem till skon']);
  assert.deepEqual(ensam(las('lyft-grund-till-skon'), 4).delar.map(x => x.namn), ['Ur vilan till skon']); assert.deepEqual(ensam(las('lyft-grund-vantan-danilo-1'), 4).delar.map(x => x.namn), ['Väntan']);
  assert.deepEqual(ensam(las('lyft-grund-vila-frasse-2'), 4).delar.map(x => x.namn), ['Slinga genom vilan']); assert.equal(rorelsensOrd('lyft-grund-vila-frasse-2'), 'slingan genom vilan 2 (Frasse)');
  assert.deepEqual(sekvens([{namn: 'lyft-grund-vila-danilo-1', rorelse: las('lyft-grund-vila-danilo-1')}, {namn: 'lyft-grund-till-skon', rorelse: las('lyft-grund-till-skon')}]).delar.map(x => x.namn), ['Slinga genom vilan 1: Danilo', 'Ur vilan till skon']);
  for (const t of [0, 0.3, (direkt.frames.length - 1) / direkt.fps]) { const b = bilden(d, t); assert.equal(b.lagda.length, 1, 'det givna kortet ritas'); assert.ok(mm(b.lagda[0].c, plats) < 0.01, 'på sin plats'); }
  assert.ok(mm(bilden(v, 0.5).frame.card.c, plats) < 0.01, 'i svansen hem är rörelsens eget kort det givna'); assert.ok(bilden(v, 0.5).nasta, 'och nästa kort står i skon');
  assert.match(rorelsensOrd('lyft-grund-hem-till-bytet-p4-danilo'), /^handen direkt till nästa kort efter första kortet till plats 4 \(Danilo\)$/);
  assert.match(rorelsensOrd('lyft-camila-hem-till-skon-p6c2-frasse'), /^handen lugnt hem till skon efter andra kortet till plats 6 \(Frasse\)$/);
  assert.match(rorelsensOrd('lyft-grund-hem-till-vilan-p4c2-frasse'), /^handen direkt hem till vilan efter andra kortet till plats 4 \(Frasse\)$/);
  // (vägen direkt hem till vilan: det givna kortet ligger i rörelsens egna rutor, och nästa kort står i skon)
  const vilan = las('lyft-grund-hem-till-vilan-p4-danilo'), vi = ensam(vilan, 4);
  assert.deepEqual(vi.delar.map(x => x.namn), ['Handen hem till vilan']); assert.ok(mm(bilden(vi, 0.5).frame.card.c, plats) < 0.01, 'det givna kortet'); assert.ok(bilden(vi, 0.5).nasta, 'nästa kort i skon');
  // En svans först i en sekvens: det givna kortet ligger från första rutan, och efter direkt följer kortet från samma källas handbyte.
  const n = (...namn: string[]): Namngiven[] => namn.map(x => ({namn: `lyft-grund-${x}`, rorelse: las(`lyft-grund-${x}`)}));
  const f = sekvens(n('hem-till-bytet-p4-danilo', 'bytet-p6-danilo'));
  assert.deepEqual(f.sekvens!.skarvar.map(x => x.mm), [0]); assert.equal(bilden(f, 0).lagda.length, 1); assert.deepEqual(f.delar.map(x => x.namn), ['Handen direkt till nästa kort: Danilo', 'Kort 1 till plats 6: Danilo']);
  const broar = n('till-skon', 'hem');
  assert.throws(() => sekvens(n('hem-till-bytet-p4-danilo', 'bytet-p6-frasse'), broar), /samma källa/);
  assert.throws(() => sekvens(n('hem-till-bytet-p4-danilo', 'hem'), broar), /Efter handen direkt till nästa kort följer kortet från handbytet/);
  assert.throws(() => sekvens(n('p6-danilo', 'hem-till-skon-p4-danilo'), broar), /spelas bara efter den/);
  // (en giv följd av sin svans hem: given lämnas i svansens ruta, och kortet ligger kvar hela vägen)
  const g = sekvens(n('p4-danilo', 'hem-till-skon-p4-danilo', 'hem')), ruta = svansensRuta('lyft-grund-hem-till-skon-p4-danilo');
  assert.deepEqual(g.sekvens!.klipp, [ruta, null, null]); assert.equal(g.frames.length, ruta + 1 + vridning.frames.length - 1 + las('lyft-grund-hem').frames.length - 1);
  for (let i = ruta; i < g.frames.length; i++) { const b = bilden(g, i / g.fps), pa = [b.frame.card, ...b.lagda].filter(k => mm(k.c, plats) < 0.01).length; assert.equal(pa, 1, `ruta ${i}: exakt ett kort på platsen`); }
});
