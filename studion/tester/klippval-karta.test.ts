// Karta, Klippen: ordningen av sekvenserna (de osäkra överst), märket på klippet som spelas (förval, ditt eller automatiskt),
// källan där den skiljer två sekvenser, vad raden med tre val visar, att ett val av det redan valda blir inget, hur en
// sekvens skrivs och vad som skiljer två med samma skrivning, vad som skiljer två tagningar av samma sekvens (rörelsen,
// annars filmen de är skurna ur), vad rutan säger utan film, och att serverns nej kommer fram i ord
// (studion/sidor/lib/klippval.ts och lib/valrad.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import {bordetFore, bordetsSkillnad, forvaletAv, kallornasSkillnad, klassernasSkillnad, klippen, klippetsFilm, klippetsOm, medSekvens, ordnaSekvenser, osakraSekvenser, registretsNamn, sekvensNamn,
  sekvensensEget, sekvensernasNoter, sparaKlippval, tagningen, urFilmen, utanFilm, type KlippRad, type SekvensRad} from '../sidor/lib/klippval.ts';
import {FORVALET_ORD, INTE_AKTUELL, VAL_ORD, nastaVal, radensVisning} from '../sidor/lib/valrad.ts';

const klipp = (id: string, o: Partial<KlippRad> = {}): KlippRad => ({
  id, namn: null, kalla: null, val: null, aktuell: true, rorelse: 'lyft-viktor-till-skon', rorelsensNamn: 'Ur vilan till skon: egen', original: 'runda', ur: 'rundan med 56 kort, del 2',
  rutor: [0, 23], fps: 24, antal: 24, efterarbete: null, bundenTill: null, omdome: null, skuren: null, snitt: null, utanKort: null, saknas: 'snitt', ...o,
});
/**
 * En sekvens där de liggande korten är kvar i filmen (insamlingen): bordet före hör till den. bord som nyckeln skriver det
 * ("D.C1 D.C2 | hand 0 | slask 7 | rygg D.C2"); null: korten är ett lager eller borta ur filmen, och bordet hör inte dit.
 */
const sekvens = (skrivs: string, bord: string | null, o: Partial<SekvensRad> = {}): SekvensRad => {
  const [filten = '', ...resten] = (bord ?? '').split(' | ');
  const del = (ord: string) => resten.find(r => r.startsWith(`${ord} `))?.slice(ord.length + 1) ?? null, lista = (t: string | null) => (t ?? '').split(' ').filter(Boolean);
  const fore = bord === null ? null : {paFilten: lista(filten), iHanden: Number(del('hand') ?? 0), iSlasken: Number(del('slask') ?? 0),
    ...(del('rygg') ? {kortMedRyggUpp: lista(del('rygg'))} : {}), ...(del('marker') ? {treMarker: del('marker')!} : {})};
  return {sekvens: bord === null ? skrivs : `${skrivs} | ${bord}`, skrivs, kalla: null, klass: null, eget: {lagger: [], slask: 0, marker: null, fore}, forval: null, varianter: [], bort: [], oklassade: [],
    spelas: null, automatiskt: false, osakert: false, ...o};
};

test('överst bara de sekvenser där det automatiska förvalet är osäkert, sedan de avgjorda, sist de med ett klipp, i registrets ordning', () => {
  const a = sekvens('VILA A1>A1', ' | hand 0 | slask 7', {oklassade: [klipp('x/1')], spelas: 'x/1', automatiskt: true});
  const b = sekvens('REDO A1>A2.3', 'D.C1 | hand 0 | slask 0', {forval: klipp('y/2', {val: 'forval'}), varianter: [klipp('y/1', {val: 'variant'})], spelas: 'y/2'});
  const c = sekvens('GIV A2.3>A2M', 'D.C1 | hand 0 | slask 0', {bort: [klipp('z/1', {val: 'bort'})]});
  const d = sekvens('GIV A2M>A3P4C1', 'D.C1 | hand 1 | slask 0', {oklassade: [klipp('w/1')], bort: [klipp('w/2', {val: 'bort'})], spelas: 'w/1', automatiskt: true});
  const e = sekvens('VILA A1>A1', null, {varianter: [klipp('v/1', {val: 'variant'}), klipp('v/2', {val: 'variant'})], spelas: 'v/1', automatiskt: true, osakert: true});
  assert.deepEqual(ordnaSekvenser([a, b, c, d, e]), {osakra: [e], avgjorda: [b, d], ettKlipp: [a, c]});
  // Valet han gör i en osäker sekvens flyttar den inte: delarna står som när registret lästes, tills sidan läses om.
  const lasta = osakraSekvenser([a, b, c, d, e]);
  const vald = {...e, forval: klipp('v/2', {val: 'forval'}), varianter: [klipp('v/1', {val: 'variant'})], spelas: 'v/2', automatiskt: false, osakert: false};
  assert.deepEqual(ordnaSekvenser([a, b, c, d, vald], lasta).osakra, [vald]);
  assert.deepEqual(ordnaSekvenser([a, b, c, d, vald]).osakra, [], 'read again: decided');
  // Klippen i sekvensen står i en fast ordning, vad han än väljer: raden flyttar sig inte under musen.
  assert.deepEqual(klippen(b).map(k => k.id), ['y/1', 'y/2']);
  assert.deepEqual(klippen(d).map(k => k.id), ['w/1', 'w/2']);
  const ny = {...b, forval: klipp('y/1', {val: 'forval'}), varianter: [klipp('y/2', {val: 'variant'})]};
  assert.deepEqual(medSekvens([a, b, c], ny), [a, ny, c]);
});

test('klippet som spelas är märkt: förval (ditt) eller förval (automatiskt); de andra inget', () => {
  const hans = sekvens('REDO A1>A2.3', null, {forval: klipp('y/2', {val: 'forval'}), varianter: [klipp('y/1', {val: 'variant'})], spelas: 'y/2'});
  const auto = sekvens('REDO A1>A2.3', null, {oklassade: [klipp('x/1'), klipp('x/2')], spelas: 'x/2', automatiskt: true});
  assert.deepEqual([forvaletAv(hans, {id: 'y/2'}), forvaletAv(hans, {id: 'y/1'}), forvaletAv(auto, {id: 'x/2'}), forvaletAv(auto, {id: 'x/1'})], ['ditt', null, 'automatiskt', null]);
  assert.equal(forvaletAv(sekvens('REDO A1>A2.3', null, {bort: [klipp('z/1', {val: 'bort'})]}), {id: 'z/1'}), null, 'allt bort: inget spelas');
  assert.deepEqual([radensVisning({aktuell: true, val: 'forval', forvalet: 'ditt'}).forvalet, radensVisning({aktuell: true, val: null, forvalet: 'automatiskt'}).forvalet, radensVisning({aktuell: true, val: null}).forvalet],
    ['förval (ditt)', 'förval (automatiskt)', null]);
  assert.deepEqual(FORVALET_ORD, {ditt: 'förval (ditt)', automatiskt: 'förval (automatiskt)'});
});

test('källan står vid sekvensen bara där den skiljer två med samma skrivning: Danilos och Frasses väg till handbytet', () => {
  const danilo = sekvens('GIV A2.3>A2M', null, {sekvens: 'GIV A2.3>A2M | källa danilo', kalla: 'danilo'});
  const frasse = sekvens('GIV A2.3>A2M', null, {sekvens: 'GIV A2.3>A2M | källa frasse', kalla: 'frasse'});
  const ensam = sekvens('GIV A2M>A3P4C1', null, {sekvens: 'GIV A2M>A3P4C1 | källa danilo', kalla: 'danilo'});
  const k = kallornasSkillnad([danilo, frasse, ensam]);
  assert.deepEqual([k.get(danilo.sekvens), k.get(frasse.sekvens), k.has(ensam.sekvens)], ['Danilo', 'Frasse', false]);
});

test('ett klipp som inte är aktuellt säger det på raden, också som förval; knapparna är de tre valen', () => {
  const v = radensVisning({aktuell: false, val: 'forval'});
  assert.equal(v.marke, INTE_AKTUELL);
  assert.equal(INTE_AKTUELL, 'gjord före dagens rörelse');
  assert.deepEqual(v.knappar.map(k => [k.ord, k.tryckt]), [['Förval', true], ['Variant', false], ['Bort', false]]);
  assert.match(v.knappar[0].titel, /ta bort valet/);
  assert.equal(radensVisning({aktuell: false, val: null}).marke, INTE_AKTUELL);
  assert.equal(radensVisning({aktuell: true, val: 'bort'}).marke, null);
  assert.deepEqual(Object.values(VAL_ORD), ['Förval', 'Variant', 'Bort']);
});

test('ett val av det redan valda tar bort valet; ett annat val ersätter det', () => {
  assert.equal(nastaVal('forval', 'forval'), null);
  assert.equal(nastaVal('bort', 'bort'), null);
  assert.equal(nastaVal(null, 'variant'), 'variant');
  assert.equal(nastaVal('variant', 'forval'), 'forval');
});

test('en sekvens skrivs med stadiets namn och ankarena med pilar; utan schemat står stadiets id', () => {
  const stadier = [{id: 'GIV', namn: 'Ett kort ut'}, {id: 'SPELARENS TUR', namn: 'Mot spelaren'}, {id: 'AVSLUT', namn: 'Rundan görs upp'}];
  assert.deepEqual(sekvensNamn('GIV A2M>A3P4C1', stadier), {stadium: 'Ett kort ut', plats: null, ankare: 'A2M → A3P4C1'});
  assert.deepEqual(sekvensNamn('SPELARENS TUR P4 A1V>A1V', stadier), {stadium: 'Mot spelaren', plats: 'plats 4', ankare: 'A1V → A1V'});
  assert.deepEqual(sekvensNamn('AVSLUT P4 ut A1>A1', stadier), {stadium: 'Rundan görs upp', plats: 'plats 4, ut', ankare: 'A1 → A1'});
  assert.deepEqual(sekvensNamn('GIV A2.3>A2M>A3P4C1'), {stadium: 'GIV', plats: null, ankare: 'A2.3 → A2M → A3P4C1'});
  assert.deepEqual(sekvensNamn('något annat'), {stadium: 'något annat', plats: null, ankare: ''});
});

test('två sekvenser med samma skrivning skiljs åt av bordet före, kort; en ensam skrivning får inget', () => {
  const sex = sekvens('VILA A1V>A1', 'D.C1 D.C2 P4.C1 P4.C2 P6.C1 P6.C2 | hand 0 | slask 0 | rygg D.C2');
  const sju = sekvens('VILA A1V>A1', 'D.C1 D.C2 P4.C1 P4.C2 P4.C3 P6.C1 P6.C2 | hand 0 | slask 0 | rygg D.C2');
  const ensam = sekvens('GIV A2M>A3P4C1', 'P4.C1 | hand 1 | slask 0');
  const lager = sekvens('VILA A1>A1', null);
  assert.deepEqual(bordetFore(sex), {filten: ['D.C1', 'D.C2', 'P4.C1', 'P4.C2', 'P6.C1', 'P6.C2'], hand: 0, slask: 0, rygg: ['D.C2'], marker: null});
  assert.deepEqual(bordetFore(sekvens('VILA A1S>A1', ' | hand 0 | slask 7')), {filten: [], hand: 0, slask: 7, rygg: [], marker: null});
  assert.equal(bordetFore(lager), null);
  const s = bordetsSkillnad([sex, sju, ensam, lager]);
  assert.equal(s.get(sex.sekvens), '6 kort på filten');
  assert.equal(s.get(sju.sekvens), '7 kort på filten');
  assert.equal(s.has(ensam.sekvens), false);
  assert.equal(s.has(lager.sekvens), false);
  // Bara slasken skiljer, och ett tomt bord.
  const tom = sekvens('VILA A1S>A1', ' | hand 0 | slask 7'), full = sekvens('VILA A1S>A1', ' | hand 0 | slask 56');
  assert.deepEqual([...bordetsSkillnad([tom, full]).values()], ['7 i slasken', '56 i slasken']);
  // Lika många kort men olika: korten som de andra inte har, i hans ord.
  const p1 = sekvens('TILLBAKA A3P4C1>A2M', 'P1.C1 P4.C1 | hand 0 | slask 0'), p2 = sekvens('TILLBAKA A3P4C1>A2M', 'P2.C1 P4.C1 | hand 0 | slask 0');
  const p3 = sekvens('TILLBAKA A3P4C1>A2M', 'P4.C1 | hand 0 | slask 0');
  const t = bordetsSkillnad([p1, p2, p3]);
  assert.equal(t.get(p1.sekvens), '2 kort på filten, med plats 1, kort 1');
  assert.equal(t.get(p2.sekvens), '2 kort på filten, med plats 2, kort 1');
  assert.equal(t.get(p3.sekvens), '1 kort på filten');
});

test('där de liggande korten är borta ur filmen säger raden bara det klippet själv visar, och filmens klass när registret har flera', () => {
  const eget = (skrivs: string, e: Partial<SekvensRad['eget']>, klass: string | null = null): SekvensRad =>
    ({...sekvens(skrivs, null), sekvens: [skrivs, ...(e.lagger?.length ? [`lägger ${e.lagger.join(' ')}`] : []), ...(e.slask ? [`slask ${e.slask}`] : []), ...(klass ? [`klass ${klass}`] : [])].join(' | '),
      klass, eget: {lagger: [], slask: 0, marker: null, fore: null, ...e}});
  // Nitton tagningar av vägen till skon, från bord med olika många kort, är en sekvens utan något att säga om bordet.
  const redo = eget('REDO A1>A2.3', {}), c3 = eget('GIV A2.3>A2.3', {lagger: ['D.C3']}), c4 = eget('GIV A2.3>A2.3', {lagger: ['D.C4']}), full = eget('VILA A1S>A1', {slask: 16});
  assert.equal(bordetFore(redo), null);
  assert.equal(sekvensensEget(redo), null);
  const s = sekvensernasNoter([redo, c3, c4, full]);
  assert.deepEqual([s.has(redo.sekvens), s.get(c3.sekvens), s.get(c4.sekvens), s.get(full.sekvens)], [false, 'lägger dealerns kort 3', 'lägger dealerns kort 4', '16 i slasken']);
  assert.equal(klassernasSkillnad([redo, c3]).size, 0, 'en enda klass säger inget');
  // En film i 4K ur enbart ankarbilder är en egen sekvens, märkt med sin klass, bredvid den vanliga.
  const vanlig = eget('REDO A1>A2.3', {}, 'kling_4 · 720p · dockans film'), fyrak = eget('REDO A1>A2.3', {}, 'klingO3_4k · 2160p · ankarbilder'), okand = eget('GIV A2.3>A2M', {});
  assert.notEqual(vanlig.sekvens, fyrak.sekvens);
  const k = sekvensernasNoter([vanlig, fyrak, c3, okand]);
  assert.deepEqual([k.get(vanlig.sekvens), k.get(fyrak.sekvens), k.get(c3.sekvens), k.get(okand.sekvens)],
    ['kling_4 · 720p · dockans film', 'klingO3_4k · 2160p · ankarbilder', 'lägger dealerns kort 3 · okänd film', 'okänd film']);
});

test('raden säger källan och längden, spelar den skurna filen och annars snittet', () => {
  assert.equal(klippetsOm(klipp('a', {kalla: 'danilo', antal: 31, fps: 24})), 'Danilo · 1,3 s');
  assert.equal(klippetsOm(klipp('a', {antal: null})), '');
  assert.equal(klippetsFilm(klipp('a', {skuren: '/filmen/klipp/v/p/a--tom-slask.mp4', snitt: '/filmen/klipp/v/p/a.mp4'})), '/filmen/klipp/v/p/a--tom-slask.mp4');
  assert.equal(klippetsFilm(klipp('a', {snitt: '/filmen/klipp/v/p/a.mp4'})), '/filmen/klipp/v/p/a.mp4');
  assert.equal(klippetsFilm(klipp('a', {utanKort: '/filmen/klipp/v/p/a.utan-liggande-kort-3.mp4', skuren: '/filmen/klipp/v/p/a.mp4', snitt: '/filmen/klipp/v/p/a.mp4'})), '/filmen/klipp/v/p/a.utan-liggande-kort-3.mp4',
    'klippet utan de liggande korten går före: så spelas det');
  assert.equal(klippetsFilm(klipp('a')), null);
  assert.equal(registretsNamn({person: 'viktor-berg', kamera: 'plats4'}), 'Viktor Berg, kamera 4');
});

test('två tagningar med olika rörelser heter efter rörelsen, med filmen och stället i den under; med samma rörelse efter filmen', () => {
  const danilos = klipp('a/049', {rorelse: 'lyft-viktor-fler-danilo-till-skon-a1-a23', rorelsensNamn: 'Till skon: Danilo', rutor: [298, 327], antal: 30});
  const egen = klipp('b/053', {ur: 'rundan med 56 kort, del 3', rutor: [0, 24], antal: 25});
  assert.deepEqual(tagningen(danilos, [danilos, egen]), {namn: 'Till skon: Danilo', om: 'ur rundan med 56 kort, del 2, 12,4 s in · 1,3 s'});
  assert.deepEqual(tagningen(egen, [danilos, egen]), {namn: 'Ur vilan till skon: egen', om: 'ur rundan med 56 kort, del 3, från början · 1 s'});
  // Ett klipp han själv har gett ett namn heter det; ett ur enbart ankarbilder har ingen rörelse att nämna.
  const tveksam = klipp('vila-tveksam/tveksam', {namn: 'tveksam', rorelse: null, rorelsensNamn: null, ur: 'film 19', rutor: [0, 72], antal: 73});
  assert.deepEqual(tagningen(tveksam, [tveksam, egen]), {namn: '”tveksam”', om: 'ur film 19, från början · 3 s'});
  const vila = {rorelse: 'lyft-viktor-fler-frasse-vila-1', rorelsensNamn: 'Byt viloställning: Frasse'};
  const sexton = klipp('runda16-3/042', {...vila, ur: 'rundan med 16 kort, del 3', rutor: [0, 56], antal: 57});
  const femtiosex = klipp('runda56-1122-1191/036', {...vila, ur: 'rundan med 56 kort, del 1', rutor: [0, 72], antal: 73});
  assert.deepEqual([sexton, femtiosex].map(k => tagningen(k, [sexton, femtiosex])), [
    {namn: 'Ur rundan med 16 kort, del 3, från början', om: 'Byt viloställning: Frasse · 2,4 s'},
    {namn: 'Ur rundan med 56 kort, del 1, från början', om: 'Byt viloställning: Frasse · 3 s'},
  ]);
  // Utan namn på rörelsen eller filmen står det som finns; utan något av dem säger raden det.
  assert.deepEqual(tagningen(klipp('c', {rorelsensNamn: null}), [klipp('c'), klipp('d', {rorelse: 'annan'})]), {namn: 'Ur rundan med 56 kort, del 2, från början', om: '1 s'});
  assert.equal(tagningen(klipp('e', {rorelsensNamn: null, ur: null}), [klipp('e'), klipp('f', {rorelse: 'annan'})]).namn, 'Okänd rörelse');
  assert.equal(urFilmen(klipp('g', {ur: null})), null);
  assert.equal(urFilmen(klipp('h', {rutor: null})), 'ur rundan med 56 kort, del 2');
});

test('en ruta utan film säger varför: efterarbetet väntar, eller klippet är inte skuret än', () => {
  assert.equal(utanFilm(klipp('a', {saknas: 'efterarbete', efterarbete: {namn: 'tom-slask', version: 1}})), 'Väntar på efterarbetet');
  assert.equal(utanFilm(klipp('b', {saknas: 'snitt'})), 'Inte skuret än');
});

test('valet skickas med fliken, och serverns nej kommer fram i ord', async () => {
  let skickat: {url: string; body: unknown} | null = null;
  const nej = (async (url: string, init: RequestInit) => {
    skickat = {url, body: JSON.parse(String(init.body))};
    return new Response(JSON.stringify({error: 'Valet är Jakobs: det sparas bara från hans flik i studion, inte från en agents sida.'}), {status: 403});
  }) as unknown as typeof fetch;
  await assert.rejects(sparaKlippval('viktor-berg', 'plats4', 'r/1', null, nej), /Valet är Jakobs/);
  assert.deepEqual(skickat, {url: '/api/filmregister/viktor-berg/plats4', body: {id: 'r/1', val: null, flik: null}});
  const tyst = (async () => { throw new Error('nätet'); }) as unknown as typeof fetch;
  await assert.rejects(sparaKlippval('viktor-berg', 'plats4', 'r/1', 'forval', tyst), /Servern svarar inte/);
});
