// Spelets ordnare för film: från spelmotorns händelser (spelmotorn/, ett steg av spelet i taget) till det dealern gör, skrivet
// som schemat skriver det (dockan/rorelsekatalog.json, begrepp.skrivs): spelet ropar ett stadium och en plats (GIV P4, GIV D,
// SPELARENS TUR P6, DEALERNS TUR, AVSLUT P4 ut, AVSLUT, INSATSER), och ordnaren lägger själv till vägarna emellan (REDO,
// TILLBAKA, VILA) så att varje steg börjar i ankaret där det förra slutade. Ren: läser ingen disk och vet inget om
// blackjackens regler. Test: filmen/tester/spelordnare.test.ts.
//
// - Nodträdet är schemat självt: vilka steg som finns mellan två ankare, och i vilket stadium, läses ur rörelsernas
//   skrivna former (dockan/rorelseschema.ts, som äger trädet och vägsökningen). Ordnaren skriver aldrig ett steg som schemat inte har; det som spelet ber om och schemat
//   saknar sägs i ord (saknas).
// - Vägen mellan två rop väljs i trädet: den kortaste, och hellre över steg som den som frågar har klipp för (finns) än
//   över ett som saknar. Efter ett kort till en spelare går handen direkt till handbytet (A2M) när nästa kort också går
//   till en spelare, annars till skon; efter stegets sista rop går dealern till ankaret där spelet väntar (vilar).
// - Ett steg som börjar och slutar i samma ankare känns inte igen på ankarena (VILA A1>A1, DEALERNS TUR A1>A1 och
//   AVSLUT P4 ut A1>A1 är alla A1>A1; dealerns kort 2–7 skrivs alla GIV A2.3>A2.3). Ett sådant steg bär därför stadiet,
//   platsen, riktningen och kortet det lägger, och kravFor ger vägväljaren (filmen/vagvaljare.ts) regeln som håller
//   klippen isär.
import {ankarenI, lasSkrivs, tradAv, vidKort, type Finns, type Katalog} from '../dockan/rorelseschema.ts';
import {egetAv, type Klipp} from '../lagret/filmregister.ts';
export type {Finns} from '../dockan/rorelseschema.ts';

/** Spelmotorns händelser som ordnaren läser dem (spelmotorn/seats.ts SeatSignalEvent); bara fälten här läses. */
export type Handelse =
  | {type: 'deal'; to: 'seat' | 'dealer'; seat: number | null; hand: number | null; cardIndex: number; faceDown?: boolean; shoeDraw?: number}
  | {type: 'reveal'; shoeDraw?: number}
  | {type: 'turn'; seat: number | null}
  | {type: 'settle'; hands: readonly {seat: number; outcome: string}[]}
  | {type: 'speak'; line?: string}
  | {type: 'idle'};

/** Ankarena där dealern står medan spelet väntar: på insatserna, på en spelare, och på att rundan ska samlas in. */
export type Vilan = 'A1S' | 'A1V' | 'A1';
/**
 * Det spelet ropar: stadiet, platsen (1–7, D för dealern) och kortet (vilket av mottagarens kort), riktningen för marker
 * (ut: dealern betalar, in: dealern tar insatsen), i ord, och varfor när ropet inte går att spela i schemat.
 */
export type Rop = {stadium: string; plats: number | 'D' | null; kort: number | null; riktning: 'ut' | 'in' | null; skrivs: string; ord: string; hinder: string | null};
/**
 * Ett steg i vägen, från ett ankare till nästa. plats och riktning står där skrivningen har dem (SPELARENS TUR P4, AVSLUT P4
 * ut), lagger är dealerns kort som steget lägger utan att ankarena säger det (D.C2–D.C7). rop: ropet steget spelar, null
 * för en väg ordnaren har lagt till själv.
 */
export type Steg = {stadium: string; ankare: [string, string]; plats: number | null; riktning: 'ut' | 'in' | null; lagger: string | null; skrivs: string; rop: number | null; ord: string};
/** Ett ordnat steg av spelet: ropen, vägens steg, dess ankare i följd, ankaret där dealern väntar efteråt med slingan som spelas där, och det som saknas i schemat. */
export type Ordnat = {rop: Rop[]; steg: Steg[]; ankare: string[]; vilar: Vilan; slinga: Steg; saknas: string[]};
const ORDNING = ['första', 'andra', 'tredje', 'fjärde', 'femte', 'sjätte', 'sjunde'];
const SKON = 'A2.3';
const kortetsAnkare = (plats: number | 'D', kort: number) => plats === 'D' ? `A3DC${kort}` : `A3P${plats}C${kort}`;
const UTFALL_UT = new Set(['win', 'blackjack']);

/**
 * Det spelet ropar för ett stegs händelser, i händelsernas ordning. Ett kort blir GIV med platsen och vilket kort det är, det
 * dolda kortets vändning DEALERNS TUR, en spelares tur SPELARENS TUR med platsen, och uppgörelsen AVSLUT per plats: in där
 * insatsen förloras, ut där dealern betalar (lika: inget), från plats 1 till 7. samlaIn: steget är insamlingen (spelets
 * collect), som blir AVSLUT följt av INSATSER. Det dealern säger (speak) har ingen rörelse och ropas inte.
 */
export function ropAv(handelser: readonly Handelse[], samlaIn = false): Rop[] {
  const rop: Rop[] = [];
  for (const h of handelser) {
    if (h.type === 'deal') {
      const kort = h.cardIndex + 1, tillDealern = h.to === 'dealer', plats = tillDealern ? 'D' as const : h.seat ?? 0;
      const hinder = !tillDealern && (h.hand ?? 0) > 0 ? `Delning: schemat har ingen kortplats för en andra hand på plats ${plats}`
        : kort > 7 ? `Schemat har sju kort per plats; det här är kort ${kort}` : null;
      rop.push({stadium: 'GIV', plats, kort, riktning: null, skrivs: `GIV ${tillDealern ? 'D' : `P${plats}`}`, hinder,
        ord: tillDealern ? (kort === 2 ? 'Dealerns dolda kort' : `Dealerns ${ORDNING[kort - 1] ?? `${kort}:e`} kort`) : `${ORDNING[kort - 1] ? ORDNING[kort - 1][0].toUpperCase() + ORDNING[kort - 1].slice(1) : `${kort}:e`} kortet till plats ${plats}`});
    } else if (h.type === 'reveal') rop.push({stadium: 'DEALERNS TUR', plats: null, kort: null, riktning: null, skrivs: 'DEALERNS TUR', hinder: null, ord: 'Dealern vänder sitt dolda kort'});
    else if (h.type === 'turn' && h.seat !== null) rop.push({stadium: 'SPELARENS TUR', plats: h.seat, kort: null, riktning: null, skrivs: `SPELARENS TUR P${h.seat}`, hinder: null, ord: `Plats ${h.seat} ska välja`});
    else if (h.type === 'settle') {
      // (en plats med flera händer efter en delning görs upp en gång, efter den första handens utfall som inte är lika)
      const perPlats = new Map<number, 'ut' | 'in'>();
      for (const hand of h.hands) if (hand.outcome !== 'push' && !perPlats.has(hand.seat)) perPlats.set(hand.seat, UTFALL_UT.has(hand.outcome) ? 'ut' : 'in');
      for (const [plats, riktning] of [...perPlats].sort((a, b) => a[0] - b[0]))
        rop.push({stadium: 'AVSLUT', plats, kort: null, riktning, skrivs: `AVSLUT P${plats} ${riktning}`, hinder: null, ord: riktning === 'ut' ? `Dealern betalar plats ${plats}` : `Dealern tar insatsen på plats ${plats}`});
    }
  }
  if (samlaIn) rop.push({stadium: 'AVSLUT', plats: null, kort: null, riktning: null, skrivs: 'AVSLUT', hinder: null, ord: 'Korten samlas in'},
    {stadium: 'INSATSER', plats: null, kort: null, riktning: null, skrivs: 'INSATSER', hinder: null, ord: 'Insatserna läggs'});
  return rop;
}

/**
 * Ordnaren för ett schema: ordna gör ett stegs rop till vägen genom ankarena, från ankaret där dealern står (star) till det
 * där spelet väntar efteråt (vilar).
 */
export function ordnare(katalog: Katalog) {
  const trad = tradAv(katalog), {kanter, kant, forflyttning, vag} = trad;
  const skriv = (stadium: string, a: string, b: string, plats: number | null, riktning: 'ut' | 'in' | null) => `${stadium} ${plats !== null ? `P${plats} ` : ''}${riktning ? `${riktning} ` : ''}${a}>${b}`;
  const ordFor = (a: string, b: string): string =>
    b === 'A2M' ? (vidKort(a) ? 'Handen direkt till nästa kort' : 'Nästa kort ur skon') : b === 'A2.3' ? (a === 'A1S' ? 'Dealern sveper bordet och går till skon' : vidKort(a) ? 'Handen hem till skon' : 'Till skon')
      : b === 'A1' ? (vidKort(a) ? 'Handen hem till vilan' : a === 'A2.3' ? 'Från skon till vilan' : 'Händerna byter vila') : b === 'A1V' ? 'Från skon till väntan' : `${a} till ${b}`;

  /**
   * Stegets nyckel, som täckningen och setet räknar det (filmen/spelsteg.ts): ankarena, och för ett steg i ett och samma
   * ankare vad det är: schemats rörelse för slingan, platsen, och dealerns kort (A1V>A1V|PEKA|P4, A2.3>A2.3|GIV-EGET|A3DC3).
   */
  const nyckel = (s: Pick<Steg, 'stadium' | 'ankare' | 'plats' | 'riktning' | 'lagger'>): string => {
    const [a, b] = s.ankare;
    if (a !== b) return `${a}>${b}`;
    return `${a}>${b}|${trad.slinga(s.stadium, a, s.plats !== null, s.riktning)?.rorelse ?? s.stadium}${s.plats !== null ? `|P${s.plats}` : ''}${s.lagger ? `|A3DC${s.lagger.slice(-1)}` : ''}`;
  };

  /** Slingan som spelas medan dealern väntar i ett ankare. */
  const slingaI = (a: Vilan): Steg => { const stadium = a === 'A1S' ? 'INSATSER' : 'VILA';
    return {stadium, ankare: [a, a], plats: null, riktning: null, lagger: null, skrivs: skriv(stadium, a, a, null, null), rop: null, ord: a === 'A1S' ? 'Väntar på insatserna' : a === 'A1V' ? 'Väntar på spelaren' : 'Vilar'}; };

  /**
   * Ordnar ett steg av spelet. rop: det spelet ropar (ropAv). star: ankaret där dealern står. vilar: ankaret där spelet
   * väntar efter steget. finns: se Finns.
   */
  function ordna(rop: readonly Rop[], star: string, vilar: Vilan, finns: Finns = () => true): Ordnat {
    const steg: Steg[] = [], saknas: string[] = [];
    let har = star;
    const lagg = (stadium: string, till: string, o: {plats?: number | null; riktning?: 'ut' | 'in' | null; lagger?: string | null; rop?: number | null; ord: string}) => {
      steg.push({stadium, ankare: [har, till], plats: o.plats ?? null, riktning: o.riktning ?? null, lagger: o.lagger ?? null, skrivs: skriv(stadium, har, till, o.plats ?? null, o.riktning ?? null), rop: o.rop ?? null, ord: o.ord});
      har = till;
    };
    /** Går till ett fast ankare över förflyttningar; false (och ett ord i saknas) när trädet inte har vägen. */
    const ga = (till: string, infor: string): boolean => {
      const v = vag(har, till, finns);
      if (!v) { saknas.push(`Schemat har ingen väg från ${har} till ${till} (${infor})`); return false; }
      for (const b of v) lagg(forflyttning(har, b)!.stadium, b, {ord: ordFor(har, b)});
      return true;
    };
    /** Ett rop som inte går att spela: sägs, och dealern står kvar. */
    const hoppa = (r: Rop, varfor: string) => { saknas.push(`${r.skrivs}: ${varfor}`); };

    rop.forEach((r, i) => {
      if (r.hinder) { hoppa(r, r.hinder); return; }
      if (r.stadium === 'GIV' && r.plats !== null && r.kort !== null) {
        const mal = kortetsAnkare(r.plats, r.kort);
        if (r.plats === 'D' && r.kort > 1) {
          // dealerns kort 2–7: från skon och tillbaka till skon i ett steg, som schemat skriver dem
          if (!kant('A2.3', 'A2.3', 'GIV')) { hoppa(r, 'schemat har inget steg för dealerns kort från skon'); return; }
          if (ga('A2.3', r.ord)) lagg('GIV', 'A2.3', {lagger: `D.C${r.kort}`, rop: i, ord: r.ord});
          return;
        }
        const fran = r.plats === 'D' ? 'A2.3' : 'A2M';
        if (!kant(fran, mal, 'GIV')) { hoppa(r, `schemat har inget steg från ${fran} till ${mal}`); return; }
        if (ga(fran, r.ord)) lagg('GIV', mal, {rop: i, ord: r.ord});
        return;
      }
      if (r.stadium === 'DEALERNS TUR') { if (!kant('A1', 'A1', 'DEALERNS TUR')) { hoppa(r, 'schemat har ingen vändning'); return; } if (ga('A1', r.ord)) lagg('DEALERNS TUR', 'A1', {rop: i, ord: r.ord}); return; }
      if (r.stadium === 'SPELARENS TUR' && typeof r.plats === 'number') { if (!kant('A1V', 'A1V', 'SPELARENS TUR')) { hoppa(r, 'schemat har ingen pekning'); return; } if (ga('A1V', r.ord)) lagg('SPELARENS TUR', 'A1V', {plats: r.plats, rop: i, ord: `Dealern pekar på plats ${r.plats}`}); return; }
      if (r.stadium === 'AVSLUT' && typeof r.plats === 'number' && r.riktning) {
        if (!kanter.some(k => k.samma && k.stadium === 'AVSLUT' && k.plats && k.riktning === r.riktning && k.a.test('A1'))) { hoppa(r, 'schemat har inga marker åt det hållet'); return; }
        if (ga('A1', r.ord)) lagg('AVSLUT', 'A1', {plats: r.plats, riktning: r.riktning, rop: i, ord: r.ord});
        return;
      }
      if (r.stadium === 'AVSLUT') { if (!kant('A1', 'A1S', 'AVSLUT')) { hoppa(r, 'schemat har ingen insamling'); return; } if (ga('A1', r.ord)) lagg('AVSLUT', 'A1S', {rop: i, ord: r.ord}); return; }
      if (r.stadium === 'INSATSER') { if (har !== 'A1S') ga('A1S', r.ord); return; }
      hoppa(r, 'ordnaren känner inte ropet');
    });
    // Efter stegets sista rop: till ankaret där spelet väntar. Efter ett kort till en spelare som följs av ett kort till en
    // spelare har handen redan gått till handbytet (ga i nästa rop väljer vägen dit).
    if (har !== vilar) ga(vilar, 'dit spelet väntar');
    return {rop: [...rop], steg, ankare: steg.length ? [steg[0].ankare[0], ...steg.map(s => s.ankare[1])] : [star], vilar, slinga: slingaI(vilar), saknas};
  }
  return {ordna, kant, slingaI, nyckel};
}

/**
 * Regeln som håller isär klipp vars ankare är samma, för vägväljaren (filmen/vagvaljare.ts VagVal.krav): ett klipp får gå
 * biten från index fran till index till i vägens ankare när det spelar just de stegen. Ett steg i ett och samma ankare
 * kräver klippets stadium, plats och riktning och kortet det lägger; över andra steg säger ankarena själva vad klippet är.
 */
export function kravFor(steg: readonly Steg[], stadier: readonly string[]) {
  return (k: Pick<Klipp, 'skrivs' | 'korten' | 'fore' | 'efter'> & {rorelse?: string}, fran: number, till: number): boolean => {
    const egna = steg.slice(fran, till);
    if (egna.length !== till - fran) return false;
    if (egna.every(s => s.ankare[0] !== s.ankare[1])) return true;
    if (egna.length !== 1) return false;
    const s = egna[0], skrivet = lasSkrivs(k.skrivs, stadier), lagger = egetAv(k).lagger;
    return !!skrivet && skrivet.stadium === s.stadium && skrivet.plats === s.plats && skrivet.riktning === s.riktning
      && (s.lagger ? lagger.length === 1 && lagger[0] === s.lagger : !lagger.length);
  };
}

/** Finns ur en lista klipp: stegen som något av dem går (två ankare i följd i dess skrivning). */
export function finnsI(klipp: readonly {skrivs: string}[]): Finns {
  const par = new Set<string>();
  for (const k of klipp) { const a = ankarenI(k.skrivs) ?? []; for (let i = 0; i + 1 < a.length; i++) par.add(`${a[i]}>${a[i + 1]}`); }
  return (a, b) => par.has(`${a}>${b}`);
}

/**
 * Ankaret där dealern väntar i spelets fas (spelmotorn/round.ts Phase; null: ingen runda): på en spelare i A1V, annars i
 * vilan A1, också mellan rundorna (Jakob 2026-12-03: vilans varianter ska synas; de är klipp i A1, och i insatsvilan A1S
 * finns bara ett klipp). Efter insamlingen, som slutar i A1S, byter dealern då vila till A1, och given börjar därifrån.
 */
export const vilarI = (fas: string | null | undefined): Vilan => fas === 'decisions' || fas === 'insurance' ? 'A1V' : 'A1';

/**
 * Ett steg spelet kan be om. kravs: spelet kommer inte runt steget (stammen: från ett kort går handen hem över skon), eller
 * ska inte gå runt det: handen direkt till nästa kort i öppningsgiven, som spelas i varje runda. En genväg (kravs false)
 * spelas när klippet finns, annars går handen över skon: handen direkt hem till vilan efter ett kort till.
 */
export type Spelsteg = {nyckel: string; steg: Steg; kravs: boolean};
/**
 * Stegen spelet kan be om, räknade med ordnaren själv: varje läge som blackjackens ordning kan ge (öppningsgiven till
 * alla sju platser och till var och en ensam, ett kort till när spelaren väljer igen och när dealern står på tur, dealerns
 * tur med uppgörelsen åt båda hållen, och insamlingen) ordnas, och stegen samlas. Först med genvägarna stängda (stammen),
 * sedan öppna. Det som inte står här ber spelet aldrig om: det är en variant.
 */
export function spelstegAv(katalog: Katalog): Spelsteg[] {
  const o = ordnare(katalog), PLATSER = [1, 2, 3, 4, 5, 6, 7], FLER = [3, 4, 5, 6, 7], vantar = vilarI('decisions'), vilar = vilarI(null);
  const giv = (plats: number | 'D', kort: number): Handelse => ({type: 'deal', to: plats === 'D' ? 'dealer' : 'seat', seat: plats === 'D' ? null : plats, hand: 0, cardIndex: kort - 1});
  const oppning = (platser: readonly number[]): Handelse[] => [...platser.map(p => giv(p, 1)), giv('D', 1), ...platser.map(p => giv(p, 2)), giv('D', 2)];
  const uppgjort = (utfall: string): Handelse => ({type: 'settle', hands: PLATSER.map(seat => ({seat, outcome: utfall}))});
  type Lage = {star: string; handelser: Handelse[]; samlaIn?: boolean; vilar: Vilan; oppning?: boolean};
  const lagen: Lage[] = [
    {star: vilar, handelser: oppning(PLATSER), vilar: vantar, oppning: true},
    ...PLATSER.map((p): Lage => ({star: vilar, handelser: [...oppning([p]), {type: 'turn', seat: p}], vilar: vantar, oppning: true})),
    ...PLATSER.flatMap(p => FLER.flatMap((k): Lage[] => [{star: vantar, handelser: [giv(p, k)], vilar: vantar}, {star: vantar, handelser: [giv(p, k), {type: 'reveal'}], vilar}])),
    {star: vantar, handelser: [{type: 'reveal'}, ...FLER.map(k => giv('D', k)), uppgjort('win'), uppgjort('lose')], vilar},
    {star: vilar, handelser: [], samlaIn: true, vilar},
  ];
  const genvag = (a: string, b: string) => vidKort(a) && b !== SKON, ut = new Map<string, Spelsteg>();
  for (const stam of [true, false]) for (const l of lagen) {
    const ordnat = o.ordna(ropAv(l.handelser, l.samlaIn), l.star, l.vilar, stam ? (a, b) => !genvag(a, b) : undefined);
    for (const s of [...ordnat.steg, ordnat.slinga]) { const n = o.nyckel(s); if (!ut.has(n)) ut.set(n, {nyckel: n, steg: s, kravs: stam || !!l.oppning}); }
  }
  return [...ut.values()];
}
