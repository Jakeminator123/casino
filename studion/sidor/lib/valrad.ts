// En rad med tre val (components/val/ValRad.tsx): Förval, Variant och Bort för en sak i en sekvens, ett klipp av en person,
// och senare grunddockans rörelser och dockans inspelningar. Här står de rena reglerna raden följer: valens ord, att ett
// klick på det som redan är valt tar bort valet (saken är oklassad igen), vad raden visar för en sak, och märket för det som
// spelas, hans förval eller det automatiska. Vad orden betyder
// står i Ordlistan (lib/words.ts). Ren kod, ingen DOM och inget nät.

/** Hans val för en sak: förvalet (det som spelas), en variant (en alternativ tagning som sparas) eller bort (spelas aldrig). */
export type Val = "forval" | "variant" | "bort";
/** Valen i radens ordning. */
export const VALEN: readonly Val[] = ["forval", "variant", "bort"];
/** Valen i hans ord. */
export const VAL_ORD: Record<Val, string> = { forval: "Förval", variant: "Variant", bort: "Bort" };
/** Det raden säger om en sak som inte är aktuell: den gjordes efter en rörelse som har ändrats sedan. */
export const INTE_AKTUELL = "gjord före dagens rörelse";
/** Vems förvalet är: hans eget, eller valt av reglerna där han inte har valt något (lagret/filmregister.ts forvalsordning). */
export type Forvalet = "ditt" | "automatiskt";
/** Märket på raden för det som spelas i sekvensen. */
export const FORVALET_ORD: Record<Forvalet, string> = { ditt: "förval (ditt)", automatiskt: "förval (automatiskt)" };

/** Valet efter ett klick: samma val en gång till tar bort det (null, oklassad), ett annat val ersätter det. */
export const nastaVal = (nu: Val | null, klick: Val): Val | null => (nu === klick ? null : klick);

/** En knapp i raden: valet, ordet, om den är intryckt och vad den säger när musen står på den. */
export type Knapp = { val: Val; ord: string; tryckt: boolean; titel: string };
/**
 * Vad raden visar utöver namnet och bilden: ett märke när saken inte är aktuell (också på ett förval), förvalets märke när
 * saken är den som spelas (forvalet: hans eller automatiskt), och de tre knapparna.
 */
export type Visning = { marke: string | null; forvalet: string | null; knappar: Knapp[] };

export function radensVisning(sak: { aktuell: boolean; val: Val | null; forvalet?: Forvalet | null }): Visning {
  return {
    marke: sak.aktuell ? null : INTE_AKTUELL,
    forvalet: sak.forvalet ? FORVALET_ORD[sak.forvalet] : null,
    knappar: VALEN.map((val) => {
      const tryckt = sak.val === val;
      return { val, ord: VAL_ORD[val], tryckt, titel: tryckt ? `${VAL_ORD[val]} (klicka igen för att ta bort valet)` : VAL_ORD[val] };
    }),
  };
}
