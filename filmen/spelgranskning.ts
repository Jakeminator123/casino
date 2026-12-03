// Granskningen av nodträdet mot en persons klipp: kan spelet spelas med det som finns? Skriver ut, i ord:
//  1. varje rop spelet kan göra (GIV P4 kort 3, SPELARENS TUR P6, DEALERNS TUR, AVSLUT P4 ut …), ordnat från där dealern
//     naturligt står, och om schemat och personens utskurna klipp räcker till hela vägen;
//  2. spelade rundor genom spelmotorn (fröade skor, så att samma körning ger samma tal): hur många steg som har klipp, och
//     vilka steg som saknas oftast.
// node filmen/spelgranskning.ts <person> <kamera> [--rundor 200] [--json]
// Läser bara: registret, schemat och listan över utskurna klipp (studion/server/klipp-routes.ts), samma väg som studions
// flik Spelet frågar. Ingen media öppnas.
import {lasKatalog} from '../lagret/filmregister.ts';
import {klippraderna, vagen} from '../studion/server/klipp-routes.ts';
import {finnsI, kravFor, ordnare, ropAv, vilarI, type Handelse, type Ordnat, type Rop, type Steg, type Vilan} from './spelordnare.ts';
import {createSession, type Snapshot} from '../spelmotorn/session.ts';

const arg = process.argv.slice(2), ord = arg.filter(a => !a.startsWith('--')), flagga = (n: string) => { const i = arg.indexOf(n); return i < 0 ? null : arg[i + 1] ?? ''; };
const [person = 'viktor-berg', kamera = 'plats4'] = ord, rundor = Number(flagga('--rundor') ?? 200), somJson = arg.includes('--json');
const rot = process.cwd(), katalog = await lasKatalog(rot), rader = await klippraderna(rot, person, kamera);
if ('varfor' in rader) { console.error(rader.varfor); process.exit(1); }
const spelbara = rader.rader.filter(r => r.utskuren && r.val !== 'bort'), finns = finnsI(spelbara), {ordna} = ordnare(katalog);

/** Ett ordnat steg mot klippen: stegen som saknar klipp, i ord. */
async function luckor(o: Ordnat): Promise<{steg: Steg; varfor: string}[]> {
  if (!o.steg.length) return [];
  const v = await vagen(rot, person, kamera, o.ankare, [], undefined, kravFor(o.steg, katalog.stadier));
  if ('varfor' in v) throw Error(v.varfor);
  return v.delar.filter(d => !d.src).flatMap(d => o.steg.slice(d.fran, d.till).map(steg => ({steg, varfor: d.id ? 'klippet är inte utskuret' : 'inget klipp'})));
}
/** Slingan i ett ankare: finns ett klipp som går den? */
async function slingan(a: Vilan) { const {slingaI} = ordnare(katalog), s = slingaI(a); return {skrivs: s.skrivs, luckor: await luckor({rop: [], steg: [s], ankare: [a, a], vilar: a, slinga: s, saknas: []})}; }

// ---- 1. ropen ett och ett ---------------------------------------------------------------------------------------------
const giv = (plats: number | 'D', kort: number): Handelse => ({type: 'deal', to: plats === 'D' ? 'dealer' : 'seat', seat: plats === 'D' ? null : plats, hand: 0, cardIndex: kort - 1});
type Fall = {namn: string; rop: Rop[]; star: string; vilar: Vilan};
const fall: Fall[] = [];
for (let n = 1; n <= 7; n++) for (let m = 1; m <= 7; m++) fall.push(m <= 2
  ? {namn: `GIV P${n} kort ${m} (öppningsgiven, ensam vid bordet)`, rop: ropAv([giv(n, m)]), star: 'A2.3', vilar: 'A1V'}
  : {namn: `GIV P${n} kort ${m} (spelaren tar ett kort)`, rop: ropAv([giv(n, m)]), star: 'A1V', vilar: 'A1V'});
for (let m = 1; m <= 7; m++) fall.push({namn: `GIV D kort ${m}${m === 2 ? ' (det dolda)' : ''}`, rop: ropAv([giv('D', m)]), star: m <= 2 ? 'A2.3' : 'A1', vilar: m <= 2 ? 'A1V' : 'A1'});
for (let n = 1; n <= 7; n++) fall.push({namn: `SPELARENS TUR P${n}`, rop: ropAv([{type: 'turn', seat: n}]), star: 'A1V', vilar: 'A1V'});
fall.push({namn: 'DEALERNS TUR (vänder det dolda kortet)', rop: ropAv([{type: 'reveal'}]), star: 'A1V', vilar: 'A1'});
for (const utfall of ['win', 'lose']) for (let n = 1; n <= 7; n++) fall.push({namn: `AVSLUT P${n} ${utfall === 'win' ? 'ut' : 'in'}`, rop: ropAv([{type: 'settle', hands: [{seat: n, outcome: utfall}]}]), star: 'A1', vilar: 'A1'});
fall.push({namn: 'AVSLUT (korten samlas in) och INSATSER', rop: ropAv([], true), star: 'A1', vilar: 'A1S'});
fall.push({namn: 'Given börjar (från insatserna till första kortet)', rop: ropAv([giv(1, 1)]), star: 'A1S', vilar: 'A1V'});

const ropsvar: {namn: string; vag: string; saknas: string[]}[] = [];
for (const f of fall) {
  const o = ordna(f.rop, f.star, f.vilar, finns), l = await luckor(o);
  ropsvar.push({namn: f.namn, vag: o.ankare.join('>'), saknas: [...o.saknas, ...l.map(x => `${x.steg.skrivs}${x.steg.lagger ? ` (lägger ${x.steg.lagger})` : ''}: ${x.varfor}`)]});
}
const slingor = await Promise.all((['A1S', 'A1V', 'A1'] as Vilan[]).map(slingan));

// ---- 2. spelade rundor ------------------------------------------------------------------------------------------------
// En enkel spelare: tar kort under 12, står annars; dubblar på 10 och 11 med två kort; delar aldrig (schemat har ingen andra
// hand på en plats) och försäkrar aldrig. Fröet väljer platserna (1–7 spelare).
const stegRaknare = new Map<string, {antal: number; saknas: number; varfor: string; vilka: Set<string>}>();
let allaSteg = 0, medKlipp = 0, helaRundor = 0, spelade = 0, delningar = 0, ropUtanSchema = new Map<string, number>();
async function ta(o: Ordnat) {
  for (const s of o.saknas) ropUtanSchema.set(s.replace(/P[1-7]/g, 'Pn'), (ropUtanSchema.get(s.replace(/P[1-7]/g, 'Pn')) ?? 0) + 1);
  const l = await luckor(o), utan = new Set(l.map(x => x.steg));
  for (const s of o.steg) {
    const nyckel = s.skrivs.replace(/P[1-7]/g, 'Pn').replace(/C[1-7]/g, 'Cm') + (s.lagger ? ' (dealerns kort 2–7)' : ''), r = stegRaknare.get(nyckel) ?? {antal: 0, saknas: 0, varfor: '', vilka: new Set<string>()};
    r.antal++; allaSteg++;
    if (utan.has(s)) { r.saknas++; r.varfor = l.find(x => x.steg === s)!.varfor; r.vilka.add(s.skrivs); } else medKlipp++;
    stegRaknare.set(nyckel, r);
  }
  return l.length + o.saknas.length;
}
for (let i = 0; i < rundor; i++) {
  const s = createSession({shoe: {mode: 'seeded', seed: `granskning-${i}`}, balance: 100000});
  // (varje plats är med i hälften av rundorna, och en plats är alltid med: talen ur rundans nummer, inte ur slumpen)
  const blandat = (n: number) => { let x = Math.imul(i * 7 + n + 1, 0x9E3779B1) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x85EBCA6B) >>> 0; return (x ^ (x >>> 13)) >>> 0; };
  const platser = [1, 2, 3, 4, 5, 6, 7].filter(n => blandat(n) % 2 === 0 || n === 1 + blandat(0) % 7);
  let snap: Snapshot = s.state(), star = 'A1S', n = 0, luckorIRundan = 0;
  const kor = async (kommando: Record<string, unknown>) => {
    const fore = snap;
    snap = s.command({...kommando, requestId: `g${i}-${n++}`, expectedVersion: fore.ver});
    const vilar = vilarI(kommando.op === 'collect' ? null : snap.view.round?.phase ?? null);
    const o = ordna(ropAv(snap.events as Handelse[], kommando.op === 'collect'), star, vilar, finns);
    luckorIRundan += await ta(o); star = o.ankare.at(-1)!;
  };
  await kor({op: 'start', bets: platser.map(seat => ({seat, main: 10}))});
  for (let vakt = 0; vakt < 80 && snap.view.round && snap.view.round.phase !== 'settled'; vakt++) {
    const r = snap.view.round;
    if (r.phase === 'insurance') { await kor({op: 'insurance', roundId: snap.view.roundId, take: false}); continue; }
    const hand = r.hands[r.active];
    if (snap.legalActions.includes('split')) delningar++;
    const action = hand.total <= 11 && hand.cards.length === 2 && hand.total >= 10 && snap.legalActions.includes('double') ? 'double' : hand.total < 12 ? 'hit' : 'stand';
    await kor({op: 'act', seat: hand.seat, handIndex: hand.handIndex, action, roundId: snap.view.roundId, turnSeq: snap.view.turnSeq});
  }
  await kor({op: 'collect', roundId: snap.view.roundId});
  spelade++; if (!luckorIRundan) helaRundor++;
}

// ---- utskriften -------------------------------------------------------------------------------------------------------
const svar = {person, kamera, klipp: rader.rader.length, utskurna: spelbara.length, rop: ropsvar, slingor, rundor: {spelade, hela: helaRundor, steg: allaSteg, medKlipp, delningar,
  saknas: [...stegRaknare].filter(([, r]) => r.saknas).sort((a, b) => b[1].saknas - a[1].saknas).map(([skrivs, r]) => ({skrivs, ...r, vilka: [...r.vilka].sort()})), ropUtanSchema: [...ropUtanSchema]}};
if (somJson) console.log(JSON.stringify(svar, null, 1));
else {
  console.log(`${rader.namn}, ${kamera}: ${rader.rader.length} klipp i registret, ${spelbara.length} utskurna och inte bortvalda.\n`);
  const ok = ropsvar.filter(r => !r.saknas.length);
  console.log(`ROPEN ETT OCH ETT: ${ok.length} av ${ropsvar.length} går att spela hela vägen.`);
  for (const r of ropsvar.filter(r => r.saknas.length)) console.log(`  ✗ ${r.namn}\n      väg ${r.vag}\n${r.saknas.map(s => `      saknar ${s}`).join('\n')}`);
  console.log('\nSLINGORNA (det som spelas medan spelet väntar):');
  for (const s of slingor) console.log(`  ${s.luckor.length ? '✗' : '✓'} ${s.skrivs}${s.luckor.length ? `: ${s.luckor[0].varfor}` : ''}`);
  console.log(`\nSPELADE RUNDOR: ${spelade} rundor, ${allaSteg} steg, ${medKlipp} med klipp (${Math.round(medKlipp / allaSteg * 100)} %). ${helaRundor} rundor gick att spela utan lucka.`);
  console.log(`  En delning var möjlig ${delningar} gånger (spelades aldrig: schemat har ingen andra hand på en plats).`);
  for (const s of svar.rundor.saknas) console.log(`  ✗ ${String(s.saknas).padStart(5)} av ${String(s.antal).padStart(5)}  ${s.skrivs}: ${s.varfor}
        ${s.vilka.join(', ')}`);
  for (const [s, antal] of ropUtanSchema) console.log(`  ✗ ${String(antal).padStart(5)} rop utan väg i schemat: ${s}`);
}
