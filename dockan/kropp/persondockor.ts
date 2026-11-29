// Persondockorna: en docka per person som är mätt ur sina egna bilder (Jakob 2026-11-27: "ett generiskt sätt att få en
// pipeline för en helt och hållet ny dealer"), grunddockan skalad efter personen (Jakob 2026-11-28). Skriven av
// avatar-auto-pipeline/ny_dealer.py: personens mått ur bilderna (avatar-auto-pipeline/personer/<person>.json, steg 15),
// dockan byggd på grunddockan (scen/bygg_docka.py --kon <namn>) och mätt på sin egen modell (dockan/verktyg/docka-matt.ts
// --fil). Ändras aldrig för hand: kör om avatar-auto-pipeline/ny_dealer.py <person>. doll.ts persondocka lägger var och
// en i LIVE_DOLLS där grunddockan sitter, och hon spelar grunddockans hela samling. Ren: bara tal.
import type {DollHand} from './doll.ts';
import type {Vec3} from '../../standarden/space.ts';

/** En persons docka: personen (mappen i avatar-auto-pipeline/input/) och modellens egna mått (som doll.ts OwnModel).
 * `kvinna` står när personens utseende i ord säger "a woman" (ny_dealer.py --utseende): editorn säger då hon och henne. */
export type PersonDocka = {person: string; model: string; kvinna?: boolean; shouldersApart: number; head: Vec3; headRadius: number;
  upperArm: number; forearm: number; trunk: number; neck: Vec3; hand: DollHand; about: Record<string, string>};

export const PERSONDOCKOR: Record<string, PersonDocka> = {};
