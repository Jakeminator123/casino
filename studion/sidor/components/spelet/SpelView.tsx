"use client";

// Spelet (/spelet/): one blackjack table. The game engine on the server deals and counts (studion/server/spel-routes.ts, the
// freestanding spelmotorn/); for every move the server answers with the plan: what the game called (GIV P4, SPELARENS TUR P6),
// the path through the dealer's anchors, and a person's clip for each stretch. The view plays the plan's clips in turn, then
// the loop of the anchor the dealer waits in, and lays each card on the table when the step that deals it has played. Cards
// are the game's own layer (the root PROJEKTET.md, step 4): the film is played without the lying cards, and the table under it
// shows them. A step without a clip is shown as missing, in the list and in the line under it, and is passed over in the film.
import { Play, RotateCcw, SkipForward } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { asApiError } from "../../lib/api.ts";
import { allaDrag, arInsamling, dra, dragTill, lasSpel, summaAv, type Drag, type Speldel, type Spelhand, type Spelkort, type Spellage, type Spelplan, type Spelsvar } from "../../lib/spelet.ts";
import { Page } from "../shell";
import { Button, ErrorState, Select, Spinner, cn } from "../ui";

const PLATSER = [7, 6, 5, 4, 3, 2, 1]; // as the picture shows them: place 1 by the shoe, to the right
const INSATSER = [0, 10, 25, 50, 100];
const VAL: Record<string, string> = { hit: "Kort", stand: "Stanna", double: "Dubbla" };
const ROD = new Set(["♥", "♦"]);

function Kort({ kort, dolt = false }: { kort: Spelkort; dolt?: boolean }) {
  if (dolt || !kort.r)
    return <span aria-label="Dolt kort" className="h-[46px] w-8 shrink-0 rounded-[5px] border border-[#7d1f1f] bg-[repeating-linear-gradient(45deg,#a42a2a_0_3px,#8c2020_3px_6px)] shadow-[0_1px_2px_rgb(0_0_0/0.5)]" />;
  return (
    <span className={cn("flex h-[46px] w-8 shrink-0 flex-col items-start rounded-[5px] border border-black/20 bg-[#f4f1e8] pl-[3px] pt-0.5 text-[12px] font-semibold leading-[13px] shadow-[0_1px_2px_rgb(0_0_0/0.5)]", ROD.has(kort.s ?? "") ? "text-[#b3261e]" : "text-[#17181a]")}>
      <span>{kort.r}</span>
      <span>{kort.s}</span>
    </span>
  );
}

/** A hand's cards, overlapping like a hand on the felt, and its sum when a card shows its face. */
function Hand({ kort, dolda }: { kort: Spelkort[]; dolda: ReadonlySet<number> }) {
  const sum = summaAv(kort.filter((k) => !dolda.has(k.drag)));
  return (
    <div className="flex min-h-[46px] items-center gap-2">
      <div className="flex [&>*+*]:-ml-3.5">{kort.map((k) => <Kort key={k.drag} kort={k} dolt={dolda.has(k.drag)} />)}</div>
      {sum ? <span className={cn("text-sm font-semibold tabular-nums", sum > 21 ? "text-underkand" : "text-soft")}>{sum}</span> : null}
    </div>
  );
}

/** What a settled hand came to, in a word. */
function utfall(h: Spelhand): { ord: string; ton: string } | null {
  if (h.tillbaka === null) return h.sprucken ? { ord: "Sprack", ton: "text-underkand" } : null;
  if (h.tillbaka > h.insats) return { ord: `+${h.tillbaka - h.insats}`, ton: "text-godkand" };
  return h.tillbaka === h.insats ? { ord: "Lika", ton: "text-dim" } : { ord: `−${h.insats}`, ton: "text-underkand" };
}

export function SpelView() {
  const [svar, setSvar] = useState<Spelsvar | null>(null);
  const [fel, setFel] = useState<Error | null>(null);
  const [nej, setNej] = useState<string | null>(null); // the game's refusal of a move, in words
  const [vantar, setVantar] = useState(false); // a move is with the server
  const [insatser, setInsatser] = useState<Record<number, number>>({ 4: 10 });
  // The plan being played: how many of its steps have played (klara), the part on screen (nu), and whether it is still playing.
  const [plan, setPlan] = useState<Spelplan | null>(null);
  const [klara, setKlara] = useState(0);
  const [nu, setNu] = useState<number | null>(null);
  const [pagar, setPagar] = useState(false);
  // The cards that have landed (by draw number), the ones still face down though the game has turned them, and the table as it
  // stood before the plan (shown through a collection, whose cards lie until its clips have played).
  const [lagda, setLagda] = useState<ReadonlySet<number>>(new Set());
  const [dolda, setDolda] = useState<ReadonlySet<number>>(new Set());
  const [forra, setForra] = useState<Spellage | null>(null);
  const [harFilm, setHarFilm] = useState(false);

  const senaste = useRef<Spelsvar | null>(null);
  const filmer = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([null, null]);
  const [framme, setFramme] = useState(0);
  // The player's own state, outside React so that a film's end reads what is true now: the plan, the index of its next part,
  // the loop of the anchor the dealer waits in, which element is on screen, and whether a film is playing.
  const kor = useRef<{ plan: Spelplan | null; i: number; slinga: string | null; framme: number; spelar: boolean; varv: number }>({ plan: null, i: 0, slinga: null, framme: 0, spelar: false, varv: 0 });

  /** The steps up to index `till` have played: their cards land, and a turned card shows its face. */
  const landa = useCallback((p: Spelplan, till: number) => {
    const { lagda: nya, vanda } = dragTill(p, till);
    setKlara(till);
    if (nya.length) setLagda((s) => new Set([...s, ...nya]));
    if (vanda.length) setDolda((s) => new Set([...s].filter((d) => !vanda.includes(d))));
  }, []);
  /** The plan has played to its end: everything it laid is on the table, and the game takes the next move. */
  const planKlar = useCallback((p: Spelplan) => {
    landa(p, p.steg.length);
    setLagda((s) => new Set([...s, ...p.rop.flatMap((r) => (r.drag !== null ? [r.drag] : []))]));
    setDolda(new Set()); setForra(null); setPagar(false); setNu(null);
  }, [landa]);

  /** A film on screen: loaded in the element behind, brought forward on its first picture, and `sedan` when it has ended. */
  const visa = useCallback((url: string, sedan: () => void) => {
    const k = kor.current, bakom = filmer.current[1 - k.framme], varv = ++k.varv;
    // (no element yet: the table is still being read. The effect below starts the film when the elements are there.)
    if (!bakom) return;
    k.spelar = true;
    const slut = () => { if (kor.current.varv === varv) { kor.current.spelar = false; sedan(); } };
    bakom.onended = slut; bakom.onerror = slut;
    bakom.oncanplay = () => {
      bakom.oncanplay = null;
      if (kor.current.varv !== varv) return;
      filmer.current[k.framme]?.pause();
      k.framme = 1 - k.framme; setFramme(k.framme); setHarFilm(true);
      void bakom.play().catch(() => { /* a start the browser refuses leaves the picture standing; the next click starts it */ });
    };
    bakom.src = url; bakom.load();
  }, []);

  /** The next thing to show: the plan's next part that has a film, and after the plan the loop, round after round. */
  const nasta = useCallback(() => {
    const k = kor.current, p = k.plan;
    if (p) {
      while (k.i < p.delar.length && !p.delar[k.i].film) landa(p, p.delar[k.i++].till);
      if (k.i < p.delar.length) {
        const del = p.delar[k.i]; setNu(k.i);
        visa(del.film!, () => { landa(p, del.till); k.i++; nasta(); });
        return;
      }
      k.plan = null; planKlar(p);
    }
    if (k.slinga) visa(k.slinga, nasta);
  }, [landa, planKlar, visa]);

  /** An answer from the server taken in: the table, and its plan to play. */
  const taIn = useCallback((s: Spelsvar, forst: boolean) => {
    if (s.plan && arInsamling(s.plan) && senaste.current) setForra(senaste.current.lage);
    senaste.current = s; setSvar(s);
    setNej(s.fel ?? null);
    const p = s.plan;
    if (!p) return;
    const k = kor.current;
    k.slinga = p.slinga.del?.film ?? null;
    if (forst || !p.steg.length) {
      // (the page opened, or a move that moves nothing: the table is shown as it stands)
      setLagda(new Set(allaDrag(s.lage))); setDolda(new Set()); setPlan(null); setPagar(false);
      if (!forst && !k.spelar && !k.plan) nasta();
      return;
    }
    setPlan(p); setKlara(0); setPagar(true);
    setDolda((d) => new Set([...d, ...p.rop.flatMap((r) => (r.stadium === "DEALERNS TUR" && r.drag !== null ? [r.drag] : []))]));
    k.plan = p; k.i = 0;
    // (the loop on screen plays to its end, where it stands in the anchor the plan starts in; with nothing playing, at once)
    if (!k.spelar) nasta();
  }, [nasta]);

  useEffect(() => {
    let lever = true;
    lasSpel().then((s) => { if (lever) taIn(s, true); }, (e: unknown) => { if (lever) setFel(asApiError(e, "Spelet")); });
    return () => { lever = false; kor.current.varv++; };
  }, [taIn]);

  // The film starts when the table has been read and the two elements are on the page: the loop of the anchor the dealer waits
  // in. Where that anchor has no loop, the first picture of a clip that starts in it stands still.
  const last = svar !== null;
  useEffect(() => {
    const k = kor.current;
    if (!last || k.spelar || k.plan) return;
    if (k.slinga) { nasta(); return; }
    const still = senaste.current?.plan?.slinga.still, ruta = filmer.current[k.framme];
    if (!still || !ruta) return;
    ruta.onloadeddata = () => { ruta.onloadeddata = null; setHarFilm(true); };
    ruta.src = still; ruta.load();
  }, [last, nasta]);

  const gor = useCallback(async (drag: Drag) => {
    setVantar(true);
    try {
      const s = await dra(drag);
      taIn(s, drag.op === "nytt");
      // (a new table: the film on screen plays to its end and the new table's loop follows; with nothing playing, at once)
      if (drag.op === "nytt" && !kor.current.spelar && !kor.current.plan) nasta();
    }
    catch (e) { setNej(asApiError(e, "Draget").message); }
    finally { setVantar(false); }
  }, [taIn]);

  /** The rest of the plan's film is passed over: its cards land at once. */
  const hoppa = () => {
    const k = kor.current, p = k.plan;
    if (!p) return;
    k.varv++; k.spelar = false; k.plan = null; filmer.current[k.framme]?.pause();
    planKlar(p); nasta();
  };

  const lage = svar ? (pagar && forra ? forra : svar.lage) : null;
  const synlig = useCallback((kort: Spelkort[]) => kort.filter((k) => !pagar || forra || lagda.has(k.drag)), [pagar, forra, lagda]);
  const dealerns = useMemo(() => {
    if (!lage) return [];
    const kort = synlig(lage.dealern);
    // (the hole card lies face down as the dealer's second card until it is turned)
    return lage.doltDrag !== null && (!pagar || lagda.has(lage.doltDrag)) ? [...kort, { r: null, s: null, drag: lage.doltDrag }] : kort;
  }, [lage, synlig, pagar, lagda]);

  if (fel) return <Page title="Spelet"><ErrorState title="Spelet kunde inte läsas" error={fel} /></Page>;
  if (!svar || !lage) return <Page title="Spelet"><div className="flex h-40 items-center justify-center"><Spinner /></div></Page>;

  const mellan = lage.fas === null, las = pagar || vantar;
  const lagdaInsatser = PLATSER.filter((n) => (insatser[n] ?? 0) > 0).map((plats) => ({ plats, insats: insatser[plats] }));
  const saknas = (plan ?? svar.plan)?.saknas ?? [];
  const andra = svar.registren.length > 1;

  return (
    <Page
      title="Spelet"
      status={<><span>{svar.namn}</span><span className="tabular-nums text-soft">Saldo {svar.lage.saldo}</span></>}
      actions={
        <>
          {andra ? <Select aria-label="Dealer" size="sm" value={`${svar.dealer}/${svar.kamera}`} onChange={(v) => { const [dealer, kamera] = v.split("/"); void gor({ op: "nytt", dealer, kamera }); }}
            options={svar.registren.map((r) => ({ value: `${r.dealer}/${r.kamera}`, label: r.namn, hint: r.kamera }))} /> : null}
          <Button variant="quiet" size="sm" icon={<RotateCcw />} disabled={vantar} onClick={() => void gor({ op: "nytt" })}>Nytt bord</Button>
        </>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* The dealer's film: two elements, the one in front playing and the one behind made ready. */}
          <div className="relative aspect-video overflow-hidden rounded-lg border border-line bg-well">
            {[0, 1].map((i) => (
              <video key={i} ref={(el) => { filmer.current[i as 0 | 1] = el; }} muted playsInline preload="auto" className={cn("absolute inset-0 h-full w-full object-contain", framme === i ? "z-10" : "z-0")} />
            ))}
            {!harFilm ? <div className="absolute inset-0 z-20 flex items-center justify-center text-sm text-faint">{svar.plan?.slinga.del ? <Spinner /> : "Inget klipp att visa i det här läget"}</div> : null}
          </div>

          {/* The table from above: the dealer's cards, then the seven places as the picture shows them. */}
          <div className="rounded-lg border border-line bg-[#12352a] p-4">
            <div className="flex flex-col items-center gap-1 pb-4">
              <span className="text-2xs font-semibold uppercase tracking-widest text-[#9fc3b3]">Dealern</span>
              <Hand kort={dealerns} dolda={dolda} />
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {PLATSER.map((n) => {
                const hander = lage.hander.filter((h) => h.plats === n), aktiv = !las && lage.aktivPlats === n, insats = hander[0]?.insats ?? insatser[n] ?? 0;
                return (
                  <div key={n} className={cn("flex min-h-[124px] flex-col items-center gap-1.5 rounded-md border px-1 py-2", aktiv ? "border-brass bg-black/25" : "border-white/10 bg-black/15")}>
                    <span className="text-2xs font-semibold uppercase tracking-wider text-[#9fc3b3]">Plats {n}</span>
                    {hander.map((h) => { const u = pagar ? null : utfall(h); return (
                      <div key={h.hand} className="flex flex-col items-center gap-0.5">
                        <Hand kort={synlig(h.kort)} dolda={dolda} />
                        {u ? <span className={cn("text-xs font-semibold tabular-nums", u.ton)}>{u.ord}</span> : null}
                      </div>
                    ); })}
                    <button type="button" disabled={!mellan || las} aria-label={`Insats på plats ${n}`}
                      onClick={() => setInsatser((v) => ({ ...v, [n]: INSATSER[(INSATSER.indexOf(v[n] ?? 0) + 1) % INSATSER.length] }))}
                      className={cn("mt-auto flex size-9 items-center justify-center rounded-full border-2 border-dashed text-xs font-semibold tabular-nums transition-colors",
                        insats ? "border-brass bg-brass/20 text-brass-hi" : "border-white/25 text-white/40", mellan && !las ? "hover:border-brass-hi" : "cursor-default")}>
                      {insats || "+"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* The one row of moves: what the game waits for now. */}
          <div className="flex min-h-10 flex-wrap items-center gap-2">
            {pagar ? <Button variant="quiet" icon={<SkipForward />} onClick={hoppa}>Hoppa över filmen</Button>
              : mellan ? <Button variant="primary" size="lg" icon={<Play />} loading={vantar} disabled={!lagdaInsatser.length} onClick={() => void gor({ op: "start", insatser: lagdaInsatser })}>Dela ut</Button>
              : lage.fas === "insurance" ? <><span className="text-sm text-dim">Försäkring?</span><Button disabled={vantar} onClick={() => void gor({ op: "forsakring", ta: true })}>Ja</Button><Button disabled={vantar} onClick={() => void gor({ op: "forsakring", ta: false })}>Nej</Button></>
              : lage.fas === "decisions" ? <><span className="text-sm text-dim">Plats {lage.aktivPlats}</span>{lage.val.map((v) => <Button key={v} variant={v === "hit" ? "primary" : "secondary"} size="lg" disabled={vantar} onClick={() => void gor({ op: "val", val: v as "hit" | "stand" | "double" })}>{VAL[v] ?? v}</Button>)}</>
              : <Button variant="primary" size="lg" loading={vantar} onClick={() => void gor({ op: "samla" })}>Nästa runda</Button>}
            {mellan && !pagar ? <span className="text-sm text-faint">Klicka på en ring för att lägga en insats</span> : null}
            {nej ? <span role="alert" className="text-sm text-underkand">{nej}</span> : null}
          </div>
        </div>

        {/* What the game called, and the path through the anchors with the clip for each stretch. */}
        <aside className="flex min-w-0 flex-col gap-3">
          <div className="rounded-lg border border-line bg-surface p-4">
            <h2 className="text-2xs font-semibold uppercase tracking-widest text-faint">Spelet ropar</h2>
            <p className="mt-2 font-mono text-xs leading-5 text-soft">{plan?.rop.length ? plan.rop.map((r) => r.skrivs).join(" · ") : "—"}</p>
          </div>
          <div className="rounded-lg border border-line bg-surface p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-2xs font-semibold uppercase tracking-widest text-faint">Vägen genom ankarena</h2>
              <span className="text-xs text-faint">Dealern står i {svar.star}</span>
            </div>
            <ol className="mt-3 flex flex-col gap-1">
              {(plan?.delar ?? []).map((d, i) => <Rad key={i} del={d} plan={plan!} spelas={pagar && nu === i} klar={d.till <= klara} />)}
              <SlingaRad svar={svar} spelas={!pagar && harFilm} />
            </ol>
          </div>
          {saknas.length ? (
            <div className="rounded-lg border border-underkand/35 bg-underkand/8 p-4">
              <h2 className="text-2xs font-semibold uppercase tracking-widest text-[#ef8b8b]">Saknas</h2>
              <ul className="mt-2 flex flex-col gap-1 text-sm text-soft">{saknas.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          ) : null}
        </aside>
      </div>
    </Page>
  );
}

/** A stretch of the path: what the dealer does in words, how it is written, and whether a clip plays it. */
function Rad({ del, plan, spelas, klar }: { del: Speldel; plan: Spelplan; spelas: boolean; klar: boolean }) {
  const steg = plan.steg.slice(del.fran, del.till);
  return (
    <li className={cn("flex items-start gap-2.5 rounded-md px-2 py-1.5", spelas ? "bg-brass/12" : "", !del.film ? "bg-underkand/8" : "")}>
      <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", !del.film ? "bg-underkand" : spelas ? "bg-brass" : klar ? "bg-godkand" : "bg-line-hi")} />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm", !del.film ? "text-[#ef8b8b]" : klar && !spelas ? "text-dim" : "text-ink")}>{steg.map((s) => s.ord).join(", ")}{!del.film ? " (inget klipp)" : ""}</span>
        <span className="block truncate font-mono text-2xs text-faint">{steg.map((s) => s.skrivs).join(" | ")}</span>
      </span>
    </li>
  );
}

/** The loop of the anchor the dealer waits in, last in the path. */
function SlingaRad({ svar, spelas }: { svar: Spelsvar; spelas: boolean }) {
  const slinga = svar.plan?.slinga;
  if (!slinga) return null;
  const finns = !!slinga.del;
  return (
    <li className={cn("mt-1 flex items-start gap-2.5 rounded-md border-t border-line px-2 pb-1.5 pt-2.5", !finns ? "bg-underkand/8" : "")}>
      <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", !finns ? "bg-underkand" : spelas ? "bg-brass" : "bg-line-hi")} />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm", finns ? "text-dim" : "text-[#ef8b8b]")}>{slinga.steg.ord}, om och om{finns ? "" : " (inget klipp)"}</span>
        <span className="block truncate font-mono text-2xs text-faint">{slinga.steg.skrivs}</span>
      </span>
    </li>
  );
}
