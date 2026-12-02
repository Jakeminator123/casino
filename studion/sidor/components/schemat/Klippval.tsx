"use client";

// Karta, Klippen (?vy=klipp): en persons klipp per sekvens ur filmregistret (lib/klippval.ts, GET /api/filmregister), och
// hans val av förval, varianter och det som är bort, en rad per klipp (components/val/ValRad.tsx). Sekvenserna med något att
// välja mellan står först; de med ett enda klipp står hopfällda under, en sida i taget. Med flera register väljer han
// register överst. Det som är valt i sidan står i adressen (?person=…&kamera=…&ettklipp=1&klippsida=…). Valet sparas bara
// från hans egen flik; en agents sida får serverns nej i ord på raden.
import { ChevronDown, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Badge, Button, EmptyState, ErrorState, Panel, SegmentedControl, Skeleton } from "../ui";
import { ValRad } from "../val/ValRad";
import {
  bordetsSkillnad, klippen, klippetsFilm, klippetsOm, lasRegistren, lasRegistret, medSekvens, ordnaSekvenser, registretsNamn,
  sekvensNamn, sparaKlippval, type Filmregistret, type KlippRad, type RegistretIListan,
} from "@/lib/klippval";

const PER_SIDA = 25;
type Stadier = readonly { id: string; namn: string }[];

/** Hur en sekvens skrivs, som Kartas andra vyer skriver en rörelse: stadiet, platsen och ankarena med pilar. */
function SekvensTitel({ skrivs, stadier }: { skrivs: string; stadier: Stadier }) {
  const n = sekvensNamn(skrivs, stadier);
  return (
    <>
      {n.stadium}
      {n.plats ? <span className="text-dim">, {n.plats}</span> : null}
      {n.ankare ? <span className="ml-2 text-brass-hi tabular-nums">{n.ankare}</span> : null}
    </>
  );
}

export function Klippval({ params, satt, round, retry, stadier }: {
  params: Pick<URLSearchParams, "get">; satt: (patch: Record<string, string | null>) => void; round: number; retry: () => void;
  /** Schemats stadier, för stadiernas namn; tomt medan schemat läses eller när det inte gick, och då står stadiets id (REDO). */
  stadier: Stadier;
}) {
  const [registren, setRegistren] = useState<RegistretIListan[] | null>(null);
  const [registret, setRegistret] = useState<Filmregistret | null>(null);
  // Ett fel per läsning; det står kvar tills samma läsning går igen.
  const [felListan, setFelListan] = useState<string | null>(null);
  const [felRegistret, setFelRegistret] = useState<string | null>(null);
  useEffect(() => {
    const c = new AbortController();
    lasRegistren(c.signal).then((r) => {
      setFelListan(null);
      setRegistren(r);
    }).catch((e: Error) => {
      if (!c.signal.aborted) setFelListan(e.message);
    });
    return () => c.abort();
  }, [round]);
  const valt = registren?.find((r) => r.person === params.get("person") && r.kamera === params.get("kamera")) ?? registren?.[0] ?? null;
  const person = valt?.person ?? null, kamera = valt?.kamera ?? null;
  useEffect(() => {
    if (!person || !kamera) return;
    const c = new AbortController();
    lasRegistret(person, kamera, c.signal).then((r) => {
      setFelRegistret(null);
      setRegistret(r);
    }).catch((e: Error) => {
      if (!c.signal.aborted) setFelRegistret(e.message);
    });
    return () => c.abort();
  }, [round, person, kamera]);
  const fel = felListan ?? felRegistret;

  const visat = registret && registret.person === person && registret.kamera === kamera ? registret : null;
  const { attValja, ettKlipp } = useMemo(() => ordnaSekvenser(visat?.sekvenser ?? []), [visat]);
  const bord = useMemo(() => bordetsSkillnad(visat?.sekvenser ?? []), [visat]);
  const oppen = params.get("ettklipp") === "1";
  const sidor = Math.max(1, Math.ceil(ettKlipp.length / PER_SIDA));
  const sida = Math.max(1, Math.min(sidor, Math.trunc(Number(params.get("klippsida")) || 1)));

  if (fel) return <ErrorState title="Klippen kunde inte läsas" error={fel} onRetry={retry} />;
  if (registren && !registren.length) return <EmptyState title="Inga klipp än" />;
  if (!registren || !visat || !person || !kamera) return <Skeleton className="h-[420px] w-full" />;

  /** Sparar hans val och lägger sekvensen i svaret på sin plats; ett nej kastas vidare till raden. */
  const spara = (k: KlippRad) => async (val: KlippRad["val"]) => {
    const svar = await sparaKlippval(person, kamera, k.id, val);
    setRegistret((r) => (r && r.person === svar.person && r.kamera === svar.kamera ? { ...r, fel: svar.fel, sekvenser: svar.sekvens ? medSekvens(r.sekvenser, svar.sekvens) : r.sekvenser } : r));
  };
  const rad = (k: KlippRad, namn: React.ReactNode, om: string) => {
    const film = klippetsFilm(k);
    return <ValRad key={k.id} namn={namn} om={om} aktuell={k.aktuell} media={film ? { src: film, sort: "film" } : null} val={k.val} onVal={spara(k)} />;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {registren.length > 1 ? (
          <SegmentedControl label="Register" value={`${person}/${kamera}`} onChange={(v) => {
            const [p, k] = v.split("/");
            satt({ person: p, kamera: k, klippsida: null });
          }} options={registren.map((r) => ({ value: `${r.person}/${r.kamera}`, label: registretsNamn(r) }))} />
        ) : (
          <h2 className="text-md font-semibold text-ink">{registretsNamn(visat)}</h2>
        )}
        <span className="text-sm text-dim tabular-nums">{visat.sekvenser.length} sekvenser · {visat.sekvenser.reduce((n, s) => n + klippen(s).length, 0)} klipp</span>
      </div>

      {visat.fel.length ? (
        <ul role="alert" className="space-y-1 rounded-md border border-underkand/40 bg-underkand/8 px-4 py-3 text-sm text-[#ef8b8b]">
          {visat.fel.map((f, i) => <li key={i}>{f}</li>)}
        </ul>
      ) : null}

      <Panel title="Att välja mellan" actions={<Badge size="md">{attValja.length}</Badge>}>
        {attValja.length ? (
          <ol className="space-y-5">
            {attValja.map((s) => (
              <li key={s.sekvens} className="space-y-2">
                <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm font-semibold text-ink">
                  <span><SekvensTitel skrivs={s.skrivs} stadier={stadier} /></span>
                  {bord.get(s.sekvens) ? <span className="text-xs font-normal text-dim">{bord.get(s.sekvens)}</span> : null}
                </h3>
                <div className="grid gap-2 lg:grid-cols-2">
                  {klippen(s).map((k, i) => rad(k, `Tagning ${i + 1}`, klippetsOm(k)))}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-faint">–</p>
        )}
      </Panel>

      <Panel
        title="Ett klipp"
        actions={
          <>
            <Badge size="md">{ettKlipp.length}</Badge>
            {ettKlipp.length ? (
              <Button size="sm" variant="quiet" aria-expanded={oppen} icon={oppen ? <ChevronDown /> : <ChevronRight />} onClick={() => satt({ ettklipp: oppen ? null : "1", klippsida: null })}>
                {oppen ? "Dölj" : "Visa"}
              </Button>
            ) : null}
          </>
        }
        flush={!oppen}
        className={oppen ? undefined : "[&>header]:border-b-0"}
      >
        {oppen ? (
          <div className="space-y-3">
            <div className="grid gap-2 lg:grid-cols-2">
              {ettKlipp.slice((sida - 1) * PER_SIDA, sida * PER_SIDA).flatMap((s) =>
                klippen(s).map((k) => rad(k, <SekvensTitel skrivs={s.skrivs} stadier={stadier} />, [bord.get(s.sekvens), klippetsOm(k)].filter(Boolean).join(" · "))),
              )}
            </div>
            {sidor > 1 ? (
              <nav className="flex items-center justify-between gap-3" aria-label="Sidor med ett klipp">
                <Button size="sm" variant="secondary" disabled={sida === 1} onClick={() => satt({ klippsida: String(sida - 1) })}>Föregående</Button>
                <span className="text-sm text-dim tabular-nums">Sida {sida} av {sidor}</span>
                <Button size="sm" variant="secondary" disabled={sida === sidor} onClick={() => satt({ klippsida: String(sida + 1) })}>Nästa</Button>
              </nav>
            ) : null}
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
