// Skyddar: korten som ett lager (editor.ts ?kortlager=1, rorelse.ts bilden; Jakob 2026-12-02: "Vi ska ju sedan lägga på som
// ett lager av kort ändå", och "låta kortet ligga så pass länge att skugga från arm och överlappande händer etc lyckas
// försvinna ... lika gärna försvinna när t.ex. P3C2 -> 'nästa ankare'"). Ett kort hör till filmen från att det delas ut till
// och med rutan där handen har nått nästa ankare. I rundan vila,4,6,d,4,6,d,vila på grunddockan ritas därför ett lagt kort
// bara i steget som börjar i kortets ankare (svansen direkt till nästa kort, som inte bär kortet själv), till och med
// stegets sista ruta, och aldrig i ett steg som börjar i A1, A2.3 eller A2M; svansen som bär det givna kortet har det på
// sin plats i varje ruta. Utan läget är bilden som förut, och dockan rör sig likadant med och utan det. Stegen läses ur
// ordnaren och rörelserna, inte ur bilden. Läser bara det som finns i dockan/rorelser/.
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
const liggerPlant = (k: {n: number[]; c: number[]}) => Math.abs(k.n[1]) > 0.999 && k.c[1] < 0.003;

const runda = ordna(handelserAv('vila,4,6,d,4,6,d,vila').handelser!, {docka: 'grund', finns: FINNS, samling});
const rorelser: Namngiven[] = runda.steg.map(s => ({namn: s.rorelse, rorelse: las(s.rorelse)}));
const f = sekvens(rorelser, [], SLAPP);
/** Stegets första och sista ruta i rundan; skarvrutan är det förra stegets sista och nästas första. */
const start = (k: number) => Math.round(f.delar[k].fran * f.fps), slut = (k: number) => Math.round(f.delar[k].till * f.fps);
/** Steget som börjar i ett kortankare utan att bära kortet i sina egna rutor: svansen direkt till nästa kort (Motion.lagt). */
const medLagtKort = (k: number) => /^A3/.test(runda.steg[k].fran.namn ?? '') && !!rorelser[k].rorelse.lagt;

test('korten som ett lager: ett lagt kort ritas bara i steget som börjar i dess ankare, till och med nästa ankare', () => {
  assert.deepEqual(runda.saknas, [], 'rundan har allt den ber om');
  assert.equal(runda.kort, 6, 'sex kort ges');
  const direkta = runda.steg.flatMap((_, k) => medLagtKort(k) ? [k] : []);
  assert.ok(direkta.length >= 2, `rundan har ${direkta.length} svansar direkt till nästa kort`);
  runda.steg.forEach((s, k) => {
    for (let x = start(k) + 1; x <= slut(k); x++) {
      const b = vid(f, x, LAGER);
      if (medLagtKort(k)) {
        assert.equal(b.lagda.length, 1, `ruta ${x} (${s.rorelse}): kortet i ankaret steget började i ligger kvar`);
        assert.ok(liggerPlant(b.lagda[0]), `ruta ${x}: det ligger plant på filten`);
        assert.ok(mm(b.lagda[0].c, f.frames[start(k)].card.c) < 0.5, `ruta ${x}: där given lade det`);
      } else assert.deepEqual(b.lagda, [], `ruta ${x} (${s.rorelse}, från ${s.fran.namn}): inget lagt kort ritas`);
    }
    // (svansen som bär det givna kortet i sina egna rutor: kortet ligger på sin plats i varje ruta, fram till nästa ankare)
    if (s.vad === 'svans' && !rorelser[k].rorelse.lagt) for (let x = start(k); x <= slut(k); x++) {
      assert.ok(liggerPlant(f.frames[x].card) && mm(f.frames[x].card.c, f.frames[start(k)].card.c) < 0.5, `ruta ${x} (${s.rorelse}): det givna kortet ligger kvar`);
    }
  });
  // (registret över lagda kort: filmensTill står på just korten som ligger i ankaret nästa steg börjar i, och är det stegets sista ruta)
  const filmens = f.sekvens!.lagda.filter(c => c.filmensTill !== undefined);
  assert.deepEqual(filmens.map(c => [c.ruta - 1, c.filmensTill]), direkta.map(k => [start(k), slut(k)]));
  // (skon: står rörelsens kort inte där, står nästa kort där; aldrig två och aldrig tom)
  const sko = kortetISkon().c;
  for (let x = 0; x <= f.frames.length - 1; x += 0.5) { const b = vid(f, x, LAGER); assert.equal(!!b.nasta, mm(b.frame.card.c, sko) > 2, `ruta ${x}: ett kort i skon`); assert.ok(b.lagda.length <= 1, `ruta ${x}: högst ett lagt kort`); }
  // (efter rundan, hemma i vilan: tom filt)
  assert.deepEqual(vid(f, f.frames.length - 1, LAGER).lagda, []);
});

test('utan läget är bilden som förut, och dockan rör sig likadant med och utan det', () => {
  const utan = sekvens(rorelser, []);   // (utan samlingens rutor: som editorn byggde rundan förut)
  for (let x = 0; x <= f.frames.length - 1; x += 0.5) {
    const forut = vid(utan, x), nu = vid(f, x), lager = vid(f, x, LAGER);
    assert.deepEqual({...nu, lagda: nu.lagda.length}, {...forut, lagda: forut.lagda.length}, `ruta ${x}: samma bild utan läget`);
    assert.deepEqual(lager.frame, nu.frame, `ruta ${x}: dockan och kortets läge är desamma med läget`);
    assert.deepEqual(lager.nasta, nu.nasta, `ruta ${x}: kortet i skon är detsamma med läget`);
  }
  assert.equal(vid(f, f.frames.length - 1).lagda.length, 6, 'utan läget ligger rundans sex kort kvar när den är slut');
});

test('en rörelse ensam: given har bara sitt eget kort, och svansarna har det givna kortet till sitt slut', () => {
  // (en giv som går hem i sin egen fil, och dealerns egna kort: rörelsens eget kort ritas hela vägen, inget lagt)
  for (const namn of ['lyft-grund-p4-danilo', 'lyft-grund-eget-c2-danilo', 'lyft-grund-fler-danilo-dealern-kort-1']) {
    const m = las(namn), e = ensam(m, 4, SLAPP[namn]);
    for (let i = 0; i < m.frames.length; i++) assert.deepEqual(vid(e, i, LAGER).lagda, [], `${namn}, ruta ${i}`);
    assert.ok(liggerPlant(e.frames[m.frames.length - 1].card), `${namn}: kortet ligger när rörelsen är slut`);
  }
  // (svansen hem till skon bär det givna kortet i sina egna rutor: det ligger på sin plats i varje ruta, också med läget)
  const hem = ensam(las('lyft-grund-hem-till-skon-p6-danilo'), 6);
  for (let i = 0; i < hem.frames.length; i++) { const b = vid(hem, i, LAGER); assert.ok(liggerPlant(b.frame.card), `hem till skon, ruta ${i}`); assert.deepEqual(b.lagda, []); assert.ok(b.nasta, 'kortet i skon'); }
  // (svansen direkt till nästa kort: dess eget kort är nästa kort, och det givna ligger kvar som lagt i varje ruta, med och utan läget)
  const direkt = ensam(las('lyft-grund-hem-till-bytet-p4-danilo'), 4);
  for (let i = 0; i < direkt.frames.length; i++) { const b = vid(direkt, i, LAGER); assert.equal(b.lagda.length, 1, `direkt, ruta ${i}`); assert.ok(liggerPlant(b.lagda[0])); assert.deepEqual(b.lagda, vid(direkt, i).lagda); }
});

test('vändningen av dealerns kort och insamlingen spelas med läget: inget lagt kort ritas i dem', () => {
  // (Kartans helrunda, med båda: vändningen har dealerns dolda kort som sitt eget och insamlingen korten den samlar som buntar)
  const plan = byggRundprov(EXEMPELRUNDA, 'vanlig', 'grund', samling, FINNS);
  const r = plan.flatMap(d => d.filer.map(namn => ({namn, rorelse: las(namn)})));
  const egna = r.flatMap((x, k) => ['VAND-EGET', 'KORT-IN'].includes(x.rorelse.made?.moment?.id ?? '') ? [k] : []);
  assert.equal(egna.length, 2, 'rundan har vändningen och insamlingen');
  const g = sekvens(r, [], SLAPP);
  for (let i = 0; i < g.frames.length; i++) assert.ok(vid(g, i, LAGER).lagda.length <= 1, `ruta ${i}: högst ett lagt kort`);
  for (const k of egna) for (let i = Math.round(g.delar[k].fran * g.fps) + 1; i <= Math.round(g.delar[k].till * g.fps); i++) assert.deepEqual(vid(g, i, LAGER).lagda, [], `${r[k].namn}, ruta ${i}`);
});
