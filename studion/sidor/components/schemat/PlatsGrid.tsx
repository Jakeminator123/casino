"use client";

// Schemat's card places (SchemaView.tsx): every card place of the doll's table (standarden/standard.ts kortplatser, through
// /api/schema) as a grid, the seats as the source numbers them in the order they lie in the picture (plats 1 by the shoe at
// the picture's right, as the editor's buttons and the map beside it have them) and the dealer's own last, card 1, 2, 3 …
// down; a cell is filled where the doll has the deal there, with how (lyft, klipp). Beside it the same places
// seen from above as in the picture, where they lie on the felt. A click opens the deal's motion. No number is written here:
// the seats' numbers and places are the source's.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Kortplan } from "./Kortplan";
import { medLivsval } from "@/lib/workshops";
import { cn } from "../ui";
import { SLAGEN, SLAG_ORD, ar, kodAv, rorelseFor, type Docka, type Post, type Schema, type Slag } from "@/lib/schemat";

/** rad: the doll has only the second half of the deal there (cards 3 to 7): how the card is played in Dockan, and what it was re-aimed from. */
type Cell = { id: string; rorelse: string | null; slag: Slag[]; poster: Post[]; rad?: NonNullable<Docka["rader"]>[string] };

/** The deal into each place of the doll's table: the posts of motions whose end is that place. */
export function cellsOf(schema: Schema, docka: Docka): Map<string, Cell> {
  const out = new Map<string, Cell>();
  for (const p of docka.platser) {
    const kod = kodAv(p.id);
    if (!kod) continue;
    const into = schema.rorelser.filter((r) => ar(kod, r.till));
    const poster = schema.poster.filter((x) => x.docka === docka.id && x.plats === p.id && into.some((r) => r.id === x.rorelse));
    const rorelse = poster[0]?.rorelse ?? rorelseFor(null, kod, schema.rorelser)?.id ?? null;
    out.set(p.id, { id: p.id, rorelse, slag: SLAGEN.filter((s) => poster.some((x) => x.slag === s)), poster, rad: docka.rader?.[p.id] });
  }
  return out;
}

export function PlatsGrid({ schema, docka, cells, onPick, liv }: { liv: string | null; schema: Schema; docka: Docka; cells: Map<string, Cell>; onPick: (rorelse: string, plats: string) => void }) {
  // The seats in the order they lie in the picture, by the mean x of their places (x toward the picture's right, the
  // dealer's left, where the shoe and plats 1 are), the dealer's own last.
  const seats = [...new Set(docka.platser.map((p) => p.plats))];
  const meanX = (s: string) => {
    const xs = docka.platser.filter((p) => p.plats === s).map((p) => p.x);
    return xs.reduce((a, b) => a + b, 0) / xs.length;
  };
  seats.sort((a, b) => (a === "D" ? 1 : b === "D" ? -1 : meanX(a) - meanX(b)));
  const cards = [...new Set(docka.platser.map((p) => p.kort))].sort((a, b) => a - b);

  const seatWord = (s: string) => (s === "D" ? "Dealern" : `Plats ${s}`);
  const cell = (s: string, k: number, wide: boolean) => {
    const place = docka.platser.find((p) => p.plats === s && p.kort === k);
    if (!place) return <td key={`${s}${k}`} />;
    const c = cells.get(place.id), full = !!c?.slag.length;
    // Only the second half of the deal exists (cards 3 to 7): the cell plays it in Dockan after the source's way to the handover.
    if (!full && c?.rad)
      return (
        <td key={`${s}${k}`} className="p-0">
          <Link
            href={medLivsval(c.rad.oppna, liv)}
            title={`${c.rad.marke}${c.rad.flyttMm != null ? `, flyttad ${c.rad.flyttMm} mm` : ""}. Bara vägen från handbytet till platsen finns: kortet spelas efter vägen från skon till handbytet.`}
            className={cn(
              "flex w-full items-center justify-center rounded-md border border-dashed border-godkand/50 bg-godkand/10 px-1 text-xs leading-tight font-medium text-[#8fe0b2] transition-colors hover:bg-godkand/20",
              wide ? "h-12 min-w-[60px]" : "h-9",
            )}
          >
            från bytet
          </Link>
        </td>
      );
    return (
      <td key={`${s}${k}`} className="p-0">
        <button
          type="button"
          disabled={!c?.rorelse}
          onClick={() => c?.rorelse && onPick(c.rorelse, place.id)}
          title={full ? c!.poster.map((p) => p.text).join("\n") : undefined}
          className={cn(
            "flex w-full items-center justify-center rounded-md border px-1 text-xs leading-tight font-medium transition-colors",
            wide ? "h-12 min-w-[60px] flex-col" : "h-9 gap-1.5",
            full ? "border-godkand/50 bg-godkand/20 text-[#8fe0b2] hover:bg-godkand/30" : "border-line bg-well text-faint hover:border-line-hi",
          )}
        >
          {full ? c!.slag.map((x) => <span key={x}>{SLAG_ORD[x].kort}</span>) : null}
        </button>
      </td>
    );
  };

  return (
    <div className="flex flex-col gap-5 md:flex-row md:flex-wrap md:items-start md:gap-6">
      {/* Wide: the seats across, the cards down. */}
      <table className="hidden border-separate border-spacing-1 text-sm md:table">
        <thead>
          <tr>
            <th />
            {seats.map((s) => (
              <th key={s} className="min-w-[60px] px-1 pb-1 text-center font-medium text-dim">
                {seatWord(s)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cards.map((k) => (
            <tr key={k}>
              <th className="pr-2 text-left font-medium whitespace-nowrap text-dim">Kort {k}</th>
              {seats.map((s) => cell(s, k, true))}
            </tr>
          ))}
        </tbody>
      </table>
      {/* Narrow (a phone): the same turned, the seats down and the cards across, as wide as the screen. */}
      <table className="w-full table-fixed border-separate border-spacing-1 text-sm md:hidden">
        <thead>
          <tr>
            <th className="w-[76px]" />
            {cards.map((k) => (
              <th key={k} className="pb-1 text-center font-medium text-dim">
                Kort {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {seats.map((s) => (
            <tr key={s}>
              <th className="pr-1 text-left font-medium whitespace-nowrap text-dim">{seatWord(s)}</th>
              {cards.map((k) => cell(s, k, false))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="w-full md:w-[400px]">
        <PlatsKarta key={docka.id + schema.gjord} docka={docka} cells={cells} onPick={onPick} liv={liv} />
      </div>
    </div>
  );
}

type Kortlandning = { id: string; x: number; z: number; vinkel: number; kalla: string | null; ruta: number; oppna: string };
type Kortlagen = { lagen: Kortlandning[]; saknas: string[] };

/** Read the default deal for this doll. An unverified landing has no location to draw. */
function PlatsKarta({ docka, cells, onPick, liv }: { docka: Docka; cells: Map<string, Cell>; onPick: (rorelse: string, plats: string) => void; liv: string | null }) {
  const [svar, setSvar] = useState<Kortlagen | null>(null);
  const [fel, setFel] = useState("");
  const [valt, setValt] = useState<string | null>(null);
  useEffect(() => {
    const avbryt = new AbortController();
    fetch("/api/kortlagen?" + new URLSearchParams({ docka: docka.id }), { signal: avbryt.signal })
      .then(async res => {
        if (!res.ok) throw Error("Kortens landningar kunde inte läsas.");
        const data: Kortlagen = await res.json();
        if (!avbryt.signal.aborted) setSvar(data);
      })
      .catch(e => { if (!avbryt.signal.aborted) setFel(e.message); });
    return () => avbryt.abort();
  }, [docka.id]);
  if (fel) return <p role="alert" className="text-sm text-underkand">{fel}</p>;
  if (!svar) return <p role="status" className="text-sm text-dim">Läser kortlägen för {docka.namn} …</p>;
  const avId = new Map(svar.lagen.map(l => [l.id, l]));
  const platser = docka.platser.flatMap(p => {
    const l = avId.get(p.id);
    return l ? [{ ...p, x: l.x, z: l.z, vinkel: l.vinkel }] : [];
  });
  const landning = valt ? avId.get(valt) : undefined;
  const rorelse = landning ? cells.get(landning.id)?.rorelse : undefined;
  return <figure>
    <Kortplan platser={platser} etikett={`Var ${docka.namn} lägger korten i sina förvalda givar, sett uppifrån`}
      visa={p => {
        const c = cells.get(p.id), hel = !!c?.slag.length;
        return {
          lage: hel ? "hel" : c?.rad ? "del" : "saknas",
          valt: p.id === valt,
          titel: `${p.plats === "D" ? "Dealern" : `Plats ${p.plats}`}, kort ${p.kort} · ${hel ? c!.slag.map(x => SLAG_ORD[x].kort).join(", ") : c?.rad ? "från handbytet" : "saknar rörelse"}`,
          oppna: () => setValt(p.id),
        };
      }} />
    <figcaption className="mt-2 text-xs text-dim">{docka.namn} · {platser.length} av {docka.platser.length} kortlägen ur de förvalda givarna. Välj ett kort för att se var det landar. Streckad kant visar vägen från handbytet.</figcaption>
    {svar.saknas.length > 0 && <p className="mt-2 text-xs text-underkand">Saknar verifierad landning · {svar.saknas.join(", ")}</p>}
    {landning && <div className="mt-3 rounded-md border border-line bg-well p-3 text-sm">
      <p className="text-ink">{landning.id} · {docka.namn} lägger kortet i ruta {landning.ruta}{landning.kalla && ` · Källa ${landning.kalla}`}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <Link className="text-brass-hi underline" href={medLivsval(landning.oppna, liv)}>Se landningen i Dockan</Link>
        {rorelse && <button type="button" className="text-dim underline" onClick={() => onPick(rorelse, landning.id)}>Rörelsens varianter</button>}
      </div>
    </div>}
  </figure>;
}
