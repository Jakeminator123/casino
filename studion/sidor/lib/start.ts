// The chain from a picture to a film on the start page (components/start/StartView.tsx), as the root PROJEKTET.md has
// it, with the workshops that do each step. Names only: what each is for stands in the glossary (lib/words.ts), not on
// the page (studion/AGENTS.md, "Studion visar, den förklarar inte"). Data only. The workshops themselves are the menu's
// (components/shell/Rail.tsx).
type Where = { name: string; href: string };
export type ChainStep = { nr: number; name: string; where: Where[] };

const DOCKAN: Where = { name: "Dockan", href: "/dockan/" };
const BESTALL: Where = { name: "Beställ", href: "/bestall/" };
const MATT: Where = { name: "Mått", href: "/matt/" };

export const START_CHAIN: readonly ChainStep[] = [
  { nr: 1, name: "Personen", where: [{ name: "Avatarer", href: "/avatarer/" }] },
  { nr: 2, name: "Rörelsen", where: [DOCKAN, { name: "Karta", href: "/karta/" }, MATT, { name: "Spegla", href: "/spegla/" }] },
  { nr: 3, name: "Inspelningen", where: [DOCKAN] },
  { nr: 4, name: "Bilderna", where: [BESTALL] },
  { nr: 5, name: "Filmen", where: [BESTALL] },
  { nr: 6, name: "Granskningen", where: [{ name: "Granska", href: "/granska/" }] },
  { nr: 7, name: "Utskärningen", where: [{ name: "Granska", href: "/granska/" }] },
];
