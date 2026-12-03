"use client";

// Karta, Klippen (?vy=klipp): en persons klipp per sekvens ur filmregistret (lib/klippval.ts, GET /api/filmregister), och
// hans val av förval, varianter och det som är bort, en rad per klipp (components/val/ValRad.tsx). Där han inte har valt
// något förval spelas ett automatiskt; klippet som spelas är märkt förval (ditt) eller förval (automatiskt). Överst står bara
// sekvenserna där det automatiska är osäkert, och varje tagning heter efter det som skiljer den från de andra (rörelsen,
// annars filmen den är skuren ur); de avgjorda och de med ett enda klipp står hopfällda under, de senare en sida i taget.
// Ett klipp utan film säger varför i sin ruta. Ett
// klick på filmen visar den stort (StortKlipp: studions Dialog och Granskas filmspelare), i en slinga, med sekvensens andra
// tagningar ett steg bort och samma tre val. Med flera register väljer han register överst. Det som är valt i sidan står i
// adressen (?person=…&kamera=…&avgjorda=1&ettklipp=1&klippsida=…). Valet sparas bara från hans egen flik; en agents sida får
// serverns nej i ord på raden.
import { ChevronDown, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Badge, Button, Dialog, EmptyState, ErrorState, IconButton, Panel, SegmentedControl, Skeleton } from "../ui";
import { FilmPlayer, type FilmPlayerHandle } from "../player";
import { ValKnappar, ValRad } from "../val/ValRad";
import { FORVALET_ORD, INTE_AKTUELL } from "@/lib/valrad";
import {
  forvaletAv, kallornasSkillnad, klippen, klippetsFilm, klippetsOm, lasRegistren, lasRegistret, medSekvens, ordnaSekvenser, osakraSekvenser, registretsNamn,
  sekvensernasNoter, sekvensNamn, sparaKlippval, tagningen, utanFilm, type Filmregistret, type KlippRad, type RegistretIListan, type SekvensRad,
} from "@/lib/klippval";

const PER_SIDA = 25;
type Stadier = readonly { id: string; namn: string }[];

/** Hur en sekvens skrivs, som Kartas andra vyer skriver en rörelse: stadiet, platsen (och källan där den skiljer två sekvenser) och ankarena med pilar. */
function SekvensTitel({ skrivs, stadier, kalla }: { skrivs: string; stadier: Stadier; kalla?: string | null }) {
  const n = sekvensNamn(skrivs, stadier);
  const efter = [n.plats, kalla].filter(Boolean).join(", ");
  return (
    <>
      {n.stadium}
      {efter ? <span className="text-dim">, {efter}</span> : null}
      {n.ankare ? <span className="ml-2 text-brass-hi tabular-nums">{n.ankare}</span> : null}
    </>
  );
}

/** En hopfälld del av sidan: rubriken, antalet och Visa/Dölj; innehållet bara när den är öppen. */
function Hopfalld({ titel, antal, oppen, vaxla, children }: { titel: string; antal: number; oppen: boolean; vaxla: () => void; children: React.ReactNode }) {
  return (
    <Panel
      title={titel}
      actions={
        <>
          <Badge size="md">{antal}</Badge>
          {antal ? (
            <Button size="sm" variant="quiet" aria-expanded={oppen} icon={oppen ? <ChevronDown /> : <ChevronRight />} onClick={vaxla}>
              {oppen ? "Dölj" : "Visa"}
            </Button>
          ) : null}
        </>
      }
      flush={!oppen}
      className={oppen ? undefined : "[&>header]:border-b-0"}
    >
      {oppen ? children : null}
    </Panel>
  );
}

/** En smal skärm (som Tailwinds max-sm): där får filmen i den stora rutan bara spela och pausa, utan raden med rutor och fart. */
const SMAL = "(max-width: 639px)";
const useSmal = () =>
  useSyncExternalStore(
    (andrad) => {
      const m = window.matchMedia(SMAL);
      m.addEventListener("change", andrad);
      return () => m.removeEventListener("change", andrad);
    },
    () => window.matchMedia(SMAL).matches,
    () => false,
  );

/**
 * Ett klipp stort (studions Dialog: stängs med ett klick utanför, Esc och Stäng) i Granskas filmspelare, i en slinga som går
 * att pausa, med sekvensens andra tagningar ett steg bort (← → och knapparna) och samma tre val som raden. Mellanslag spelar
 * och pausar. Ett klipp utan film säger varför.
 */
function StortKlipp({ sekvens, id, stadier, bord, kalla, onId, onClose, spara }: {
  sekvens: SekvensRad | null; id: string | null; stadier: Stadier; bord: string | null; kalla: string | null;
  onId: (id: string) => void; onClose: () => void; spara: (k: KlippRad) => (val: KlippRad["val"]) => Promise<void>;
}) {
  const alla = useMemo(() => (sekvens ? klippen(sekvens) : []), [sekvens]);
  const i = alla.findIndex((k) => k.id === id), k = i >= 0 ? alla[i] : null;
  const spelare = useRef<FilmPlayerHandle>(null);
  const [slinga, setSlinga] = useState(true);
  const [spelar, setSpelar] = useState(false);
  const smal = useSmal();
  const ga = useCallback((steg: number) => { if (i >= 0 && alla.length > 1) onId(alla[(i + steg + alla.length) % alla.length].id); }, [i, alla, onId]);
  // Filmytan tar tangenterna när rutan öppnas, inte Stäng (där skulle mellanslaget stänga den).
  const yta = useCallback((el: HTMLDivElement | null) => { if (el) requestAnimationFrame(() => el.focus({ preventScroll: true })); }, []);
  useEffect(() => {
    if (!k) return;
    const tangent = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const mal = e.target instanceof Element ? e.target : null;
      if (mal?.closest("input, textarea, select, [role=radio], [role=slider]")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        ga(e.key === "ArrowLeft" ? -1 : 1);
      } else if (e.key === " " && !mal?.closest("button")) {
        e.preventDefault();
        spelare.current?.toggle();
      }
    };
    window.addEventListener("keydown", tangent);
    return () => window.removeEventListener("keydown", tangent);
  }, [k, ga]);
  if (!sekvens || !k) return null;
  const film = klippetsFilm(k), t = tagningen(k, alla), forvalet = forvaletAv(sekvens, k);
  return (
    <Dialog open onOpenChange={(o) => (o ? null : onClose())} width={1000} title={<SekvensTitel skrivs={sekvens.skrivs} stadier={stadier} kalla={kalla} />} description={bord ?? undefined}>
      <div ref={yta} tabIndex={-1} className="flex flex-col gap-3 focus:outline-none">
        {film ? (
          <FilmPlayer
            ref={spelare}
            src={film}
            fps={k.fps}
            frames={k.antal}
            aspect={16 / 9}
            loop={slinga}
            onLoopChange={setSlinga}
            controls={!smal}
            bigPlay={false}
            label={t.namn}
            onLoaded={() => void spelare.current?.play()}
            onPlayingChange={setSpelar}
            // Bilden så stor som rutans bredd ger (16:9) och raden under den (inte på en smal skärm), men aldrig högre än 60 % av fönstret.
            className={smal ? "h-[min(60vh,calc((100vw_-_72px)*0.5625))]" : "h-[min(60vh,calc(min(960px,100vw_-_72px)*0.5625_+_44px))]"}
          />
        ) : (
          <div className="grid aspect-video w-full place-items-center rounded-lg bg-well text-sm text-dim">{utanFilm(k)}</div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {alla.length > 1 || (film && smal) ? (
            <div className="flex items-center gap-1">
              {film && smal ? <IconButton label={spelar ? "Pausa" : "Spela"} icon={spelar ? <Pause className="fill-current" /> : <Play className="fill-current" />} variant="secondary" onClick={() => spelare.current?.toggle()} /> : null}
              {alla.length > 1 ? (
                <>
                  <IconButton label="Föregående tagning" kbd="←" icon={<ChevronLeft />} variant="secondary" onClick={() => ga(-1)} />
                  <span className="w-12 text-center text-sm text-dim tabular-nums">{i + 1} av {alla.length}</span>
                  <IconButton label="Nästa tagning" kbd="→" icon={<ChevronRight />} variant="secondary" onClick={() => ga(1)} />
                </>
              ) : null}
            </div>
          ) : null}
          <div className="flex min-w-48 flex-1 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-ink">{t.namn}</span>
              {forvalet ? <Badge tone={forvalet === "ditt" ? "brass" : "neutral"}>{FORVALET_ORD[forvalet]}</Badge> : null}
              {k.aktuell ? null : <Badge tone="remark">{INTE_AKTUELL}</Badge>}
            </div>
            {t.om ? <span className="text-xs text-dim tabular-nums">{t.om}</span> : null}
          </div>
          <ValKnappar key={k.id} val={k.val} onVal={spara(k)} />
        </div>
      </div>
    </Dialog>
  );
}

export function Klippval({ params, satt, round, retry, stadier }: {
  params: Pick<URLSearchParams, "get">; satt: (patch: Record<string, string | null>) => void; round: number; retry: () => void;
  /** Schemats stadier, för stadiernas namn; tomt medan schemat läses eller när det inte gick, och då står stadiets id (REDO). */
  stadier: Stadier;
}) {
  const [registren, setRegistren] = useState<RegistretIListan[] | null>(null);
  const [registret, setRegistret] = useState<Filmregistret | null>(null);
  // Sekvenserna som var osäkra när registret lästes: en sekvens står kvar överst när han väljer i den, tills sidan läses om.
  const [osakra, setOsakra] = useState<Set<string> | null>(null);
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
      setOsakra(osakraSekvenser(r.sekvenser));
    }).catch((e: Error) => {
      if (!c.signal.aborted) setFelRegistret(e.message);
    });
    return () => c.abort();
  }, [round, person, kamera]);
  const fel = felListan ?? felRegistret;

  const visat = registret && registret.person === person && registret.kamera === kamera ? registret : null;
  const delarna = useMemo(() => ordnaSekvenser(visat?.sekvenser ?? [], osakra ?? undefined), [visat, osakra]);
  const bord = useMemo(() => sekvensernasNoter(visat?.sekvenser ?? []), [visat]);
  const kallor = useMemo(() => kallornasSkillnad(visat?.sekvenser ?? []), [visat]);
  const { ettKlipp } = delarna;
  const oppen = params.get("ettklipp") === "1", avgjordaOppen = params.get("avgjorda") === "1";
  const sidor = Math.max(1, Math.ceil(ettKlipp.length / PER_SIDA));
  const sida = Math.max(1, Math.min(sidor, Math.trunc(Number(params.get("klippsida")) || 1)));
  // Klippet som visas stort: dess sekvens och id (sidans eget läge, inte adressens).
  const [stort, setStort] = useState<{ sekvens: string; id: string } | null>(null);
  const stortId = useCallback((id: string) => setStort((s) => (s ? { ...s, id } : s)), []);

  if (fel) return <ErrorState title="Klippen kunde inte läsas" error={fel} onRetry={retry} />;
  if (registren && !registren.length) return <EmptyState title="Inga klipp än" />;
  if (!registren || !visat || !person || !kamera) return <Skeleton className="h-[420px] w-full" />;

  /** Sparar hans val och lägger sekvensen i svaret på sin plats; ett nej kastas vidare till raden. */
  const spara = (k: KlippRad) => async (val: KlippRad["val"]) => {
    const svar = await sparaKlippval(person, kamera, k.id, val);
    setRegistret((r) => (r && r.person === svar.person && r.kamera === svar.kamera ? { ...r, fel: svar.fel, sekvenser: svar.sekvens ? medSekvens(r.sekvenser, svar.sekvens) : r.sekvenser } : r));
  };
  const rad = (s: SekvensRad, k: KlippRad, namn: React.ReactNode, om: string) => {
    const film = klippetsFilm(k);
    return (
      <ValRad key={k.id} namn={namn} om={om} aktuell={k.aktuell} media={film ? { src: film, sort: "film" } : null} tom={utanFilm(k)}
        onForstora={() => setStort({ sekvens: s.sekvens, id: k.id })} val={k.val} forvalet={forvaletAv(s, k)} onVal={spara(k)} />
    );
  };
  /** Sekvenser med flera tagningar: rubriken, och en rad per tagning som heter efter det som skiljer den från de andra. */
  const lista = (sekvenser: readonly SekvensRad[]) => (
    <ol className="space-y-5">
      {sekvenser.map((s) => (
        <li key={s.sekvens} className="space-y-2">
          <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm font-semibold text-ink">
            <span><SekvensTitel skrivs={s.skrivs} stadier={stadier} kalla={kallor.get(s.sekvens)} /></span>
            {bord.get(s.sekvens) ? <span className="text-xs font-normal text-dim">{bord.get(s.sekvens)}</span> : null}
          </h3>
          <div className="grid gap-2 lg:grid-cols-2">
            {klippen(s).map((k, _i, alla) => {
              const t = tagningen(k, alla);
              return rad(s, k, t.namn, t.om);
            })}
          </div>
        </li>
      ))}
    </ol>
  );
  const stortSekvens = stort ? visat.sekvenser.find((s) => s.sekvens === stort.sekvens) ?? null : null;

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

      <Panel title="Att välja mellan" actions={<Badge size="md">{delarna.osakra.length}</Badge>}>
        {delarna.osakra.length ? lista(delarna.osakra) : <p className="text-sm text-faint">–</p>}
      </Panel>

      <Hopfalld titel="Avgjorda" antal={delarna.avgjorda.length} oppen={avgjordaOppen} vaxla={() => satt({ avgjorda: avgjordaOppen ? null : "1" })}>
        {lista(delarna.avgjorda)}
      </Hopfalld>

      <Hopfalld titel="Ett klipp" antal={ettKlipp.length} oppen={oppen} vaxla={() => satt({ ettklipp: oppen ? null : "1", klippsida: null })}>
        <div className="space-y-3">
          <div className="grid gap-2 lg:grid-cols-2">
            {ettKlipp.slice((sida - 1) * PER_SIDA, sida * PER_SIDA).flatMap((s) =>
              klippen(s).map((k) => rad(s, k, <SekvensTitel skrivs={s.skrivs} stadier={stadier} kalla={kallor.get(s.sekvens)} />,
                // (källan står i rubriken när den skiljer två sekvenser åt; då inte en gång till under)
                [bord.get(s.sekvens), klippetsOm(kallor.has(s.sekvens) ? { ...k, kalla: null } : k)].filter(Boolean).join(" · "))),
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
      </Hopfalld>

      <StortKlipp sekvens={stortSekvens} id={stort?.id ?? null} stadier={stadier} bord={stortSekvens ? bord.get(stortSekvens.sekvens) ?? null : null}
        kalla={stortSekvens ? kallor.get(stortSekvens.sekvens) ?? null : null} onId={stortId} onClose={() => setStort(null)} spara={spara} />
    </div>
  );
}
