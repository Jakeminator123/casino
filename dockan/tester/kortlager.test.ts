// Skyddar: korten som ett lager (editor.ts ?kortlager=1, rorelse.ts bilden; Jakob 2026-12-02: "att de försvinner i samma
// stund som kortet helt delats ut så att dockan och dess filmer inte har kvar kort när sedan klipparbete tar över med gamla
// kort"). I rundan vila,4,6,d,4,6,d,vila på grunddockan ritas inget lagt kort i någon ruta, och varje kort ritas från skon
// till rutan före ankaret där handen lämnar det (A3PnCm där svansen tar vid, A3DC1 där dealerns första kort slutar, A3DC2
// ur sitt ankare), och inte därifrån förrän nästa kort tar över; kortet i skon ritas som förut. Utan läget är bilden som
// förut, och dockan rör sig likadant med och utan det. Ankarrutorna läses ur ordnaren, rörelserna och ankarfilerna, inte ur
// bilden. Läser bara det som finns i dockan/rorelser/.
//   node --test dockan/tester/kortlager.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {handelserAv, ordna} from '../editor/ordnare.ts';
import {byggRundprov, EXEMPELRUNDA} from '../editor/rundprov.ts';
import {bilden, ensam, kortetISkon, sekvens, type Motion, type Namngiven} from '../editor/rorelse.ts';
import {dealernsAnkare, slapprutor, type Samling} from '../editor/dockval.ts';

const DATA = new URL('../rorelser/', import.meta.url);
const FINNS = new Set(readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));
const last = new Map<string, unknown>();
const las = <X = Motion>(namn: string): X => (last.get(namn) ?? (last.set(namn, JSON.parse(readFileSync(new URL(`${namn}.json`, DATA), 'utf8'))), last.get(namn))) as X;
const samling = las<Samling>('samling-grund');
const ANKARE = dealernsAnkare(samling).map(n => las<{made?: {fil?: string; ruta?: number}}>(n));
const SLAPP = slapprutor(samling, ANKARE);
const LAGER = true;
const vid = (f: ReturnType<typeof sekvens>, ruta: number, kortlager = false) => bilden(f, ruta / f.fps, [], undefined, undefined, undefined, kortlager);
const mm = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000;

const runda = ordna(handelserAv('vila,4,6,d,4,6,d,vila').handelser!, {docka: 'grund', finns: FINNS, samling});
const rorelser: Namngiven[] = runda.steg.map(s => ({namn: s.rorelse, rorelse: las(s.rorelse)}));
const f = sekvens(rorelser, [], SLAPP);
const start = (k: number) => Math.round(f.delar[k].fran * f.fps);
/**
 * Ankarrutan för varje kort i rundan, i rundans rutor: där svansen tar vid (ordnarens tillRuta), sista rutan i en giv som
 * slutar i ankaret där kortet har landat (A3DC1), eller ankarets egen ruta (ankare-fler-grund-a3dc<m>.json).
 */
const ANKARRUTOR = runda.steg.flatMap((s, k) => {
  if (s.vad !== 'kort') return [];
  const m = rorelser[k].rorelse;
  if (s.tillRuta !== null) return [start(k) + s.tillRuta];
  if (/^A3/.test(s.till.namn ?? '') && m.ankare?.slut === s.till.namn) return [start(k) + m.frames.length - 1];
  const ankaret = ANKARE.find(a => a.made?.fil === s.rorelse);
  assert.ok(ankaret, `${s.rorelse}: ankaret där kortet har landat finns`);
  return [start(k) + ankaret!.made!.ruta!];
});

test('korten som ett lager: inget lagt kort ritas, och varje kort ritas från skon till rutan före sitt ankare', () => {
  assert.deepEqual(runda.saknas, [], 'rundan har allt den ber om');
  assert.equal(ANKARRUTOR.length, 6, 'sex kort ges'); assert.equal(runda.kort, 6);
  // (rutorna där ett kort börjar: det första står i skon från början, de andra från rutan där nästa rörelse tar ett nytt kort ur skon)
  const borjar = [0, ...f.sekvens!.borjar];
  assert.equal(borjar.length, ANKARRUTOR.length + 1, 'efter det sista kortet står ett nytt i skon');
  ANKARRUTOR.forEach((a, j) => {
    assert.ok(borjar[j] < a && a < borjar[j + 1], `kort ${j + 1}: ankaret ${a} ligger mellan rutan där kortet börjar (${borjar[j]}) och nästa korts (${borjar[j + 1]})`);
    const kort = f.frames[a].card;
    assert.ok(Math.abs(kort.n[1]) > 0.999 && kort.c[1] < 0.003, `kort ${j + 1}: i ankarrutan ${a} ligger kortet plant på filten`);
  });
  const lamnat = (x: number) => ANKARRUTOR.some((a, j) => a <= x && x < borjar[j + 1]);
  const sko = kortetISkon().c;
  let dolda = 0;
  // (varje ruta och varje halv ruta: också mellan två rutor där ett nytt kort tar över, där kortet är det förra)
  for (let x = 0; x <= f.frames.length - 1; x += 0.5) {
    const b = vid(f, x, LAGER);
    assert.deepEqual(b.lagda, [], `ruta ${x}: inget lagt kort ritas`);
    assert.equal(b.delas, !lamnat(x), `ruta ${x}: kortet ${lamnat(x) ? 'är lämnat på sin plats och ritas inte' : 'delas och ritas'}`);
    // (skon: står rörelsens kort inte där, står nästa kort där; aldrig två och aldrig tom)
    assert.equal(!!b.nasta, mm(b.frame.card.c, sko) > 2, `ruta ${x}: ett kort i skon`);
    if (!b.delas) dolda++;
  }
  assert.ok(dolda > 100, `kortet är lämnat i ${dolda / 2} rutor`);
  // (kortet ritas till rutan före ankaret och inte i den)
  for (const a of ANKARRUTOR) { assert.equal(vid(f, a - 1, LAGER).delas, true, `ruta ${a - 1}`); assert.equal(vid(f, a, LAGER).delas, false, `ankarrutan ${a}`); }
});

test('utan läget är bilden som förut, och dockan rör sig likadant med och utan det', () => {
  const utan = sekvens(rorelser, []);   // (utan samlingens rutor: som editorn byggde rundan förut)
  for (let x = 0; x <= f.frames.length - 1; x += 0.5) {
    const forut = vid(utan, x), nu = vid(f, x), lager = vid(f, x, LAGER);
    assert.deepEqual(nu, forut, `ruta ${x}: samma bild utan läget`);
    assert.equal(nu.delas, true, `ruta ${x}: kortet som delas ritas`);
    assert.deepEqual(lager.frame, nu.frame, `ruta ${x}: dockan och kortets läge är desamma med läget`);
    assert.deepEqual(lager.nasta, nu.nasta, `ruta ${x}: kortet i skon är detsamma med läget`);
  }
  assert.equal(vid(f, f.frames.length - 1).lagda.length, 6, 'utan läget ligger rundans sex kort kvar när den är slut');
});

test('en giv som går hem i sin egen fil: kortet ritas till rutan före den där handen lämnar det', () => {
  for (const [namn, ruta] of [['lyft-grund-p4-danilo', 50], ['lyft-grund-eget-c2-danilo', 41], ['lyft-grund-eget-c3-danilo', 45], ['lyft-grund-fler-danilo-dealern-kort-1', 44]] as const) {
    const m = las(namn), e = ensam(m, 4, SLAPP[namn]);
    if (namn !== 'lyft-grund-fler-danilo-dealern-kort-1') assert.equal(SLAPP[namn], ruta, `${namn}: samlingens eller ankarets ruta`);
    for (let i = 0; i < m.frames.length; i++) assert.equal(vid(e, i, LAGER).delas, i < ruta, `${namn}, ruta ${i}`);
  }
  // (utan samlingens rutor försvinner kortet där det ligger, inte senare)
  const m = las('lyft-grund-p4-danilo');
  for (let i = 0; i < m.frames.length; i++) assert.equal(vid(ensam(m, 4), i, LAGER).delas, i < m.rests, `utan rutan, ruta ${i}`);
  // (svansen hem till skon ensam: det givna kortet ligger från första rutan och ritas aldrig; svansen direkt till nästa kort
  // ensam: dess kort är nästa kort, som ritas, och det givna, som ligger, ritas inte)
  const hem = ensam(las('lyft-grund-hem-till-skon-p6-danilo'), 6), direkt = ensam(las('lyft-grund-hem-till-bytet-p4-danilo'), 4);
  for (let i = 0; i < hem.frames.length; i++) { const b = vid(hem, i, LAGER); assert.equal(b.delas, false); assert.ok(b.nasta, 'kortet i skon'); }
  for (let i = 0; i < direkt.frames.length; i++) { const b = vid(direkt, i, LAGER); assert.equal(b.delas, true); assert.deepEqual(b.lagda, []); }
  assert.equal(vid(direkt, 0).lagda.length, 1, 'utan läget ligger det givna kortet');
});

test('vändningen av dealerns kort och insamlingen spelas med läget utan fel', () => {
  // (Kartans helrunda, med båda: vad de visar med läget är inte bestämt än; här bara att de spelas, och att inget lagt kort ritas)
  const plan = byggRundprov(EXEMPELRUNDA, 'vanlig', 'grund', samling, FINNS);
  const r = plan.flatMap(d => d.filer.map(namn => ({namn, rorelse: las(namn)})));
  assert.ok(r.some(x => x.rorelse.made?.moment?.id === 'VAND-EGET') && r.some(x => x.rorelse.made?.moment?.id === 'KORT-IN'));
  const g = sekvens(r, [], SLAPP);
  for (let i = 0; i < g.frames.length; i++) assert.deepEqual(vid(g, i, LAGER).lagda, [], `ruta ${i}`);
});
