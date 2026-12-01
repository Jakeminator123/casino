"use client";

import {ArrowDown, Check, CircleDashed, GitBranch} from "lucide-react";
import {RUNDLAGEN, type Rundlage} from "../../../../dockan/editor/rundprov.ts";
import {cn} from "../ui";

const vagar: Record<Rundlage, {namn:string; steg:string}> = {
  vanlig: {namn:"Spelarna väljer", steg:"Stanna eller ta kort → dealern vänder och kan dra kort"},
  "alla-tjocka": {namn:"Alla spelare spricker", steg:"Extrakort till spelarna → direkt till insamlingen"},
  "dealer-blackjack": {namn:"Dealerblackjack direkt", steg:"Dealern vänder sitt andra kort → direkt till insamlingen"},
};

/** Choosing a branch keeps the seats and all counts that branch can actually reach. */
export function antalForVag(antal:string, lage:Rundlage) {
  if (lage === "vanlig") return antal;
  return [...antal].map((n,p) => {
    if (p === 0) return "2";
    if (n === "0") return n;
    return lage === "dealer-blackjack" ? "2" : String(Math.max(3,Number(n)));
  }).join("");
}

export function RundansVagar({lage, valj, marker}: {lage:string; valj:(l:Rundlage)=>void; marker:React.ReactNode}) {
  return <section aria-label="Vägar genom en blackjackrunda" className="rounded-lg border border-line bg-well p-3 sm:p-4">
    <h3 className="flex items-center gap-2 text-base font-semibold text-ink"><GitBranch aria-hidden className="size-4 text-brass-hi"/>Vägar genom rundan</h3>
    <div className="mt-3 flex items-center gap-2 text-sm"><span className="rounded border border-brass/50 px-2 py-0.5 text-brass-hi">A1</span>Öppningsgiv</div>
    <div className="relative my-2 grid gap-2 border-l border-line-strong pl-4 sm:grid-cols-3">
      {RUNDLAGEN.map(l => <button key={l} type="button" aria-pressed={l===lage} onClick={()=>valj(l)}
        className={cn("rounded-md border p-2.5 text-left text-sm",l===lage?"border-brass bg-brass/10":"border-line bg-surface hover:border-brass")}>
        <span className="flex items-center justify-between gap-2 font-semibold text-ink">{vagar[l].namn}{l===lage && <Check className="size-4 shrink-0 text-brass-hi"/>}</span>
        <span className="mt-1 block text-xs leading-relaxed text-dim">{vagar[l].steg}</span>
      </button>)}
    </div>
    <p className="flex flex-wrap items-center gap-2 text-sm text-ink"><ArrowDown className="size-4 text-brass-hi"/>Insamling till slasken <span className="text-brass-hi">A1 → A1S</span> · Hem till vila <span className="text-brass-hi">A1S → A1</span></p>
    <div className="mt-3 grid gap-1 border-t border-line pt-2 text-sm text-dim">
      <p><CircleDashed aria-hidden className="mr-1 inline size-3.5"/> Split · saknar kortplatser och ankare för två händer på samma plats.</p>
      <p>Dubbling · själva extrakortet går att spela. Höjd insats och utfall styrs av spelet.</p>
      <p>{marker} · enskilda rörelser för utbetalning och intag. Helrundan använder digitala insatser.</p>
    </div>
  </section>;
}
