"use client";

import Link from "next/link";
import {useEffect, useMemo, useState} from "react";
import {Play, Search} from "lucide-react";
import {Badge, Button, ErrorState, Select, Skeleton, Switch, TextField, buttonClasses} from "../ui";
import {KALLOR, KROPPSDEL, SAKERHET, filmtid, filtreraKallsegment, kategorinamn, kortplats, lasKallsegment, oppnaKallsegment, type Kallsegment} from "@/lib/kallsegment";
import {medLivsval} from "@/lib/workshops";

const PER_SIDA = 25;
const options = (values: Record<string, string>, first: string) => [
  {value: "alla", label: first}, ...Object.entries(values).map(([value, label]) => ({value, label})),
];

export function Kallsegmentslista({params, satt, round, retry}: {
  params: Pick<URLSearchParams, "get">; satt: (patch: Record<string, string | null>) => void; round: number; retry: () => void;
}) {
  const [segment, setSegment] = useState<Kallsegment[] | null>(null);
  const [fel, setFel] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setFel(null);
    lasKallsegment(controller.signal).then(setSegment).catch((e: Error) => {
      if (!controller.signal.aborted) setFel(e.message);
    });
    return () => controller.abort();
  }, [round]);
  const kalla = params.get("kalla") ?? "", hand = params.get("hand") ?? "", kat = params.get("kat") ?? "";
  const text = params.get("sok") ?? "", spelbara = params.get("spelbara") === "1", sort = params.get("sort") ?? "tid";
  const kategorier = useMemo(() => Object.fromEntries([...new Set(segment?.map(s => s.kat))].sort((a, b) => kategorinamn(a).localeCompare(kategorinamn(b), "sv")).map(k => [k, kategorinamn(k)])), [segment]);
  const resultat = useMemo(() => filtreraKallsegment(segment ?? [], {kalla, hand, kat, text, spelbara, sort}), [segment, kalla, hand, kat, text, spelbara, sort]);
  const välj = (key: string, value: string) => satt({[key]: value === "alla" || !value ? null : value, sida: null});
  const sidor = Math.max(1, Math.ceil(resultat.length / PER_SIDA));
  const sida = Math.max(1, Math.min(sidor, Math.trunc(Number(params.get("sida")) || 1)));
  const början = (sida - 1) * PER_SIDA;
  if (fel) return <ErrorState title="Källsegmenten kunde inte läsas" error={fel} onRetry={retry} />;
  if (!segment) return <Skeleton className="h-56 w-full" />;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TextField type="search" label="Sök segment" icon={<Search />} placeholder="Segment, rörelse eller plats" defaultValue={text} onChange={e => välj("sok", e.target.value)} />
        <Select label="Källa" value={kalla || "alla"} options={options(KALLOR, "Båda källorna")} onChange={v => välj("kalla", v)} />
        <Select label="Kroppsdel" value={hand || "alla"} options={options(KROPPSDEL, "Händer och huvud")} onChange={v => välj("hand", v)} />
        <Select label="Kategori" value={kat || "alla"} options={options(kategorier, "Alla kategorier")} onChange={v => välj("kat", v)} />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="text-sm text-dim tabular-nums" aria-live="polite">{resultat.length} av {segment.length} segment</span>
        <Select aria-label="Sortera på" size="sm" value={sort} options={[
          {value: "tid", label: "Filmtid"}, {value: "kalla", label: "Källa"}, {value: "hand", label: "Kroppsdel"}, {value: "kat", label: "Kategori"},
        ]} onChange={v => välj("sort", v)} />
        <Switch size="sm" label="Endast spelbara" checked={spelbara} onChange={on => välj("spelbara", on ? "1" : "")} />
      </div>
      <p className="text-xs text-dim">Filmtid och synlighet kommer från mätningen. Kategorin är en tolkning av rörelsen.</p>
      {!resultat.length ? <p className="text-sm text-dim">Inga segment matchar sökningen.</p> : (
        <>
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {resultat.slice(början, början + PER_SIDA).map(s => {
              const href = oppnaKallsegment(s), plats = kortplats(s);
              return (
                <li key={s.id} className="grid gap-2 px-4 py-3 transition-colors hover:bg-raised/40 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:items-center">
                  <div>
                    <div className="font-medium text-ink">{kategorinamn(s.kat)}{plats ? <span className="ml-2 text-sm text-dim">{plats}</span> : null}</div>
                    <div className="text-xs text-dim">{KALLOR[s.kalla]} · {KROPPSDEL[s.hand]} · <span className="tabular-nums">{s.id}</span></div>
                  </div>
                  <div className="space-y-0.5 text-xs text-dim">
                    <div className="text-sm text-ink tabular-nums">{filmtid(s.franSekund)}–{filmtid(s.tillSekund)}</div>
                    <div>{s.syns === null ? "Synlighet saknas" : Math.round(s.syns * 100) + " % synligt"} · {SAKERHET[s.saker] ?? s.saker}</div>
                  </div>
                  {/* Quiet in every row, so that the list reads as segments and not as a column of buttons. */}
                  {href ? <Link className={buttonClasses({variant:"quiet",size:"sm"})} href={medLivsval(href, params.get("liv"))} aria-label={`Öppna ${s.id} i Dockan`}><Play className="size-3.5" /> Öppna i Dockan</Link> : (
                    <div className="text-xs text-faint sm:max-w-52"><Badge>Saknas</Badge>{s.orsak ? <span className="ml-2">{s.orsak}</span> : null}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {sidor > 1 ? <nav className="flex items-center justify-between gap-3" aria-label="Sidor med källsegment">
            <Button size="sm" variant="secondary" disabled={sida === 1} onClick={() => satt({sida: String(sida - 1)})}>Föregående</Button>
            <span className="text-sm text-dim tabular-nums">Sida {sida} av {sidor}</span>
            <Button size="sm" variant="secondary" disabled={sida === sidor} onClick={() => satt({sida: String(sida + 1)})}>Nästa</Button>
          </nav> : null}
        </>
      )}
    </div>
  );
}
