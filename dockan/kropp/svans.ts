// SVANSARNA: vad högern gör från rutan där den lämnar kortet (rörelseschemats A3PnCm), och mönstret som väljer mellan dem.
// Jakob 2026-11-30, om handens sväng på vägen hem efter varje kort: "Jag vill också att den lilla handrörelse som görs av
// grunddockan med ena handen mellan givar till spelare antingen ska kunna finnas, men om den ska finnas så ska den varieras
// med andra." Och samma dag, om vägen hem efter rundans sista kort: "en skarv/tillbakaankare som går från respektive plats
// giv tillbaka till VILA/A1". Grundens väg hem står kvar i givens fil, tal för tal; bredvid ligger tre svansar som egna filer
// (dockan/verktyg/lyft-till-docka.ts korSvansar och korVilan), och samlingen (dockan/rorelser/samling-<docka>.json, fältet
// svansar) säger vilka varje kortplats har. Vilken som spelas följer av vad som kommer härnäst, inte av slump: mönstret står
// här, på ett ställe, och skrivs in i samlingen som det är. Ren: ingen I/O och ingen three.js.

/** En svans: grundens väg hem (i givens egen fil), källans vridning hem, direkt till nästa handbyte, eller direkt hem till vilan. */
export type Svansslag = 'grund' | 'vridning' | 'direkt' | 'vilan';

/** Vad varje svans är: rörelseschemats rörelse, ankaret den slutar i, och i ord vad högern gör. */
export const SVANSSLAG: Record<Svansslag, {schema: 'HEM-TILL-SKON' | 'HEM-TILL-BYTET' | 'HEM-TILL-VILAN'; till: 'A2.3' | 'A2M' | 'A1'; vad: string}> = {
  grund: {schema: 'HEM-TILL-SKON', till: 'A2.3', vad: 'grundens väg hem, som den står i givens fil från rutan där handen lämnar kortet: handen svänger hem i en enda vridning och öppnar sig till en platt hand'},
  vridning: {schema: 'HEM-TILL-SKON', till: 'A2.3', vad: 'källans vridning: handen följer underarmen hem, vridningen är spridd över hela vägen och näven hålls till sista fjärdedelen'},
  direkt: {schema: 'HEM-TILL-BYTET', till: 'A2M', vad: 'direkt till nästa kort: högern står kvar vid kortet som källan och går sedan till handbytet, medan vänstern redan drar nästa kort ur skon'},
  vilan: {schema: 'HEM-TILL-VILAN', till: 'A1', vad: 'direkt hem till vilan: högern från kortet och vänstern från skon samtidigt, och kroppen reser sig med dem'},
};

/**
 * MÖNSTRET FÖR VÄXLINGEN, i den ordning reglerna prövas. Källorna går aldrig hem när nästa kort följer inom 0,7 s (Danilo 0
 * av 18, Frasse 0 av 53; live-bj/data/segment.json): hem går handen bara före en paus eller en vila. Före en vila och efter
 * rundans sista kort går den direkt hem till vilan; före en paus i spelet hem till skon (en paus i spelarnas tur har i
 * filmen en egen vila, A1V, som dockan inte har än). Grunden spelas bara där den väljs vid namn. Ingen slump: samma runda ger
 * samma svansar. Ett val som en dag ska slumpas tar ett frö, och säger det.
 */
export const SVANSMONSTER = {
  regler: [
    {nar: 'vald', vad: 'en svans är vald vid namn för just det här kortet', svans: 'den valda'},
    {nar: 'kort', vad: 'nästa kort följer, från samma källa', svans: 'direkt'},
    {nar: 'vila', vad: 'en vila följer, eller rundans sista kort', svans: 'vilan'},
    {nar: 'paus', vad: 'spelet väntar på en spelare, eller nästa kort ges av en annan källa', svans: 'vridning'},
  ],
  grund: 'bara där den väljs vid namn',
  slump: 'ingen: valet följer av vad som kommer härnäst. Ett val som slumpas tar ett frö.',
  sedan: 'efter direkt måste nästa del vara bytet-p<plats> från samma källa (handbytet A2M är ett per källa); efter vilan står dockan i vilan (A1)',
} as const;

/**
 * Svansen efter ett kort: `nasta` säger vad som följer ('kort': ett nytt kort ges, av källan `nastaKalla`; 'vila': dealern
 * vilar, eller rundan är slut; 'paus': spelet väntar, och inget kort följer genast), `kalla` är källan till given som just
 * lade kortet, `vald` ett val vid namn och `finns` de svansar given har som egna filer (samlingens svansar.kortplatser).
 * Svaret är slaget och skälet i ord. Saknas svansen som mönstret väljer går handen hem till skon, och skälet säger det.
 * Ren och utan slump.
 */
export function svansFor(lage: {nasta: 'kort' | 'paus' | 'vila'; kalla: string; nastaKalla?: string | null; vald?: Svansslag | null}, finns: {vridning?: unknown; direkt?: unknown; vilan?: unknown} = {vridning: true, direkt: true, vilan: true}): {slag: Svansslag; varfor: string} {
  const har = (s: Svansslag) => s === 'grund' || !!finns[s];
  if (lage.vald && har(lage.vald)) return {slag: lage.vald, varfor: 'vald vid namn'};
  const utan = lage.vald ? `${lage.vald} är vald men finns inte för den här given; ` : '';
  if (lage.nasta === 'kort' && lage.nastaKalla === lage.kalla && har('direkt')) return {slag: 'direkt', varfor: `${utan}nästa kort följer från samma källa`};
  if (lage.nasta === 'vila' && har('vilan')) return {slag: 'vilan', varfor: `${utan}dealern vilar härnäst`};
  const varfor = lage.nasta === 'vila' ? 'given har ingen svans direkt hem till vilan' : lage.nasta === 'paus' ? 'en paus följer' : lage.nastaKalla !== lage.kalla ? 'nästa kort ges av en annan källa, och handbytet är ett per källa' : 'given har ingen svans direkt till nästa kort';
  return har('vridning') ? {slag: 'vridning', varfor: `${utan}${varfor}`} : {slag: 'grund', varfor: `${utan}${varfor}; given har ingen svans med källans vridning`};
}
