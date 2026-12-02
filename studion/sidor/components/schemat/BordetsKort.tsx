"use client";

import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { useState } from "react";
import { Kortplan } from "./Kortplan";
import { insamlingslank, sammaBordskort, valdaBordskort, vidKort } from "@/lib/bordskort";
import { filUrl } from "@/lib/bibliotek";
import type { Docka, Schema } from "@/lib/schemat";
import { medLivsval } from "@/lib/workshops";
import { buttonClasses, cn } from "../ui";

const platsnamn = (s: string) => s === "D" ? "Dealern" : `Plats ${s}`;
type Plats = Docka["platser"][number];

/** Kortens mitt och riktning kommer från livebordets mått. Plats 1 ligger vid skon till höger i bilden. */
function Bord({ platser, kort, vald, valj }: { platser: Plats[]; kort: Set<string>; vald: string; valj: (s: string) => void }) {
  const antal = (plats: string) => platser.filter(k => k.plats === plats && kort.has(k.id)).length;
  return <figure className="min-w-0">
    <Kortplan platser={platser} etikett="Valda kort på bordet, sett uppifrån" platsval={{vald, valj, antal}}
      visa={p => kort.has(p.id) ? {lage: "lagd", titel: `${platsnamn(p.plats)}, kort ${p.kort}`}
        : p.kort === 1 && antal(p.plats) === 0 ? {lage: "tom"} : null} />
    <figcaption className="mt-2 text-xs text-dim">Ljusa kort är valda. En tom kontur visar en plats utan kort.</figcaption>
  </figure>;
}

export function BordetsKort({ schema, docka, val, andra, liv, visa }: {
  schema: Schema; docka: Docka; val: string | null; andra: (val: string) => void;
  liv: string | null; visa: (id: string, kort: string) => void;
}) {
  const [plats, setPlats] = useState("7");
  const [kortnr, setKortnr] = useState(1);
  const valda = valdaBordskort(docka, val), finns = new Set(valda);
  const kortHar = docka.platser.filter(p => p.plats === plats);
  const aktuellt = kortHar.find(p => p.kort === kortnr) ?? kortHar[0];
  const insamling = schema.rorelser.find(r => r.id === "KORT-IN");
  const länk = insamlingslank(schema, docka.id, valda);
  const inspelning = schema.poster.find(p => p.docka === docka.id && p.rorelse === "KORT-IN" && p.fil && sammaBordskort(p.inspelning?.bordskort, valda));
  const rörelser = schema.rorelser.filter(r => aktuellt && schema.poster.some(p =>
    p.rorelse === r.id && p.docka === docka.id && p.slag === "lyft" && p.oppna && vidKort(p, aktuellt.id)));
  const toggla = (p: Plats) => {
    if (finns.has(p.id)) finns.delete(p.id); else finns.add(p.id);
    setKortnr(p.kort);
    andra(docka.platser.filter(k => finns.has(k.id)).map(k => k.id).join(","));
  };
  const upptagna = docka.platser.filter(p => p.kort === 1).map(p => ({
    namn: platsnamn(p.plats), antal: docka.platser.filter(k => k.plats === p.plats && finns.has(k.id)).length,
  })).filter(p => p.antal > 0);
  return (
    <div className="grid gap-5">
      <section className="overflow-hidden rounded-xl border border-line-strong bg-surface">
        <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-5 py-4">
          <h2 className="font-display text-xl font-semibold text-ink">Kort på bordet</h2>
          <span className="text-sm text-dim" aria-live="polite">{valda.length} kort · {upptagna.length} platser</span>
        </header>
        <div className="grid items-center gap-5 p-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(210px,1fr)] lg:gap-8 lg:p-6">
          <Bord platser={docka.platser} kort={finns} vald={plats} valj={setPlats} />
          <fieldset className="min-w-0">
            <legend className="font-display text-lg font-semibold text-ink">{platsnamn(plats)}</legend>
            <p className="mt-1 mb-3 text-sm text-dim">Välj vilka kort som ligger kvar.</p>
            <div className="flex flex-wrap gap-1.5">
              {kortHar.map(p => <button key={p.id} type="button" aria-pressed={finns.has(p.id)} aria-label={`${platsnamn(plats)}, kort ${p.kort}`}
                onClick={() => toggla(p)} className={cn("grid h-11 w-8 place-items-center rounded-sm border font-semibold tabular-nums sm:w-9",
                  finns.has(p.id) ? "border-brass bg-brass text-brass-ink" : "border-line-strong bg-well text-dim hover:border-brass")}>{p.kort}</button>)}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-dim">
              <button type="button" disabled={!valda.length} onClick={() => andra("")} className="underline hover:text-ink disabled:opacity-40">Töm bordet</button>
              <button type="button" onClick={() => andra(valdaBordskort(docka, null).join(","))} className="underline hover:text-ink">Dealern och plats 7</button>
            </div>
          </fieldset>
        </div>
        {insamling && <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-well/45 px-5 py-4">
          <div className="grid gap-1">
            <h3 className="text-base font-semibold text-ink">Samla korten till slasken</h3>
            <p className="text-sm text-dim">{upptagna.length ? upptagna.map(p => `${p.namn} (${p.antal})`).join(" · ") : "Bordet är tomt"}</p>
            <p className="text-xs text-faint">Från {insamling.fran} till {insamling.till} · {schema.stadier.find(s => s.id === insamling.stadium)?.namn}</p>
          </div>
          {länk && valda.length > 0 ? <Link className={buttonClasses({ variant: "primary" })} href={medLivsval(länk, liv)}><Play className="size-4" /> Spela insamlingen</Link>
            : <button type="button" disabled className={buttonClasses({ variant: "secondary" })}><Play className="size-4" /> Spela insamlingen</button>}
        </footer>}
        {inspelning?.fil && <details key={inspelning.fil} className="border-t border-line px-5 py-3">
          <summary className="cursor-pointer text-sm text-brass-hi">Se insamlingen från kamera 4</summary>
          <video aria-label={inspelning.text} controls playsInline preload="none" src={filUrl(inspelning.fil)}
            className="mt-2 aspect-video w-full max-w-xl rounded-md bg-well" />
        </details>}
      </section>
      {aktuellt && <section className="rounded-xl border border-line bg-surface p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">Rörelser för {platsnamn(plats).toLocaleLowerCase("sv")}</h2>
          <select aria-label="Kort för en enskild rörelse" value={aktuellt.kort} onChange={e => setKortnr(Number(e.target.value))}
            className="rounded-md border border-line-strong bg-raised px-3 py-1.5 text-sm text-ink">
            {kortHar.map(p => <option key={p.id} value={p.kort}>Kort {p.kort}</option>)}
          </select>
        </div>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {rörelser.map(r => <button key={r.id} type="button" onClick={() => visa(r.id, aktuellt.id)}
            className="flex items-center justify-between gap-3 border-t border-line py-2.5 text-left text-sm text-soft hover:text-brass-hi">
            {r.namn}<ArrowRight aria-hidden="true" className="size-4 shrink-0 text-faint" />
          </button>)}
        </div>
      </section>}
    </div>
  );
}
