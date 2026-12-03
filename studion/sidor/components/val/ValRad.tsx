"use client";

// <ValRad namn="Till skon: Danilo" om="ur rundan med 56 kort, del 2, 12,4 s in · 1,3 s" aktuell={false}
//   media={{src, sort: "film"}} tom="Inte skuret än" onForstora={visaStort} val="forval" forvalet="ditt" onVal={spara} />
// En rad med tre val för en sak i en sekvens: Förval, Variant och Bort (lib/valrad.ts). Raden vet inget om var saken kommer
// ifrån (en persons klipp, grunddockans rörelser, dockans inspelningar): den visar namnet, det lilla under det, märket när
// saken inte är aktuell (också på ett förval), förvalets märke när saken är den som spelas (hans eget eller automatiskt),
// en liten film eller bild när en adress finns (annars en ruta med orden i tom),
// och de tre knapparna. Med onForstora visar ett klick på filmen eller bilden den stort (det gör den som har raden), och
// filmen spelas på plats med den lilla knappen i hörnet; utan den spelar ett klick på filmen den på plats. Ett klick på det
// som redan är valt tar bort valet. onVal sparar: medan dess löfte väntar är knapparna upptagna, och ett nej (ett kastat
// Error) står i ord under dem, inte som en ruta över sidan. Det sparade valet kommer tillbaka genom val. ValKnappar är de
// tre knapparna ensamma, för en stor visning av samma sak.
import { Film, Maximize2, Pause, Play } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { nastaVal, radensVisning, type Forvalet, type Val } from "@/lib/valrad";
import { Badge, Spinner, cn } from "../ui";

/** Det raden kan spela eller visa: en film (spelas i en slinga vid ett klick) eller en bild. */
export type ValRadMedia = { src: string; sort: "film" | "bild" };

const PA: Record<Val, string> = {
  forval: "border-brass/60 bg-brass/14 text-brass-hi",
  variant: "border-variant/55 bg-variant/12 text-[#9db3f8]",
  bort: "border-underkand/55 bg-underkand/12 text-[#ef8b8b]",
};

/** Knappen över hela bilden som visar den stort. */
function Forstora({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="Visa stort" title="Visa stort" onClick={onClick} className="group absolute inset-0 cursor-zoom-in">
      <span className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/55 text-white opacity-70 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [&_svg]:size-3.5">
        <Maximize2 />
      </span>
    </button>
  );
}

/** En liten film i en slinga. Med forstora visar ett klick på bilden den stort och knappen i hörnet spelar den här; annars spelar ett klick var som helst. */
function LitenFilm({ src, forstora }: { src: string; forstora?: () => void }) {
  const film = useRef<HTMLVideoElement>(null);
  const [spelar, setSpelar] = useState(false);
  const vaxla = () => {
    const v = film.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => setSpelar(false));
    else v.pause();
  };
  return (
    <>
      <video ref={film} src={src} muted loop playsInline preload="metadata" onPlay={() => setSpelar(true)} onPause={() => setSpelar(false)} className="size-full object-contain" />
      {forstora ? (
        <>
          <Forstora onClick={forstora} />
          <button
            type="button"
            aria-label={spelar ? "Pausa" : "Spela"}
            title={spelar ? "Pausa" : "Spela här"}
            onClick={vaxla}
            className="absolute bottom-1 left-1 grid size-6 place-items-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80 [&_svg]:size-3"
          >
            {spelar ? <Pause className="fill-current" /> : <Play className="ml-px fill-current" />}
          </button>
        </>
      ) : (
        <button type="button" aria-label={spelar ? "Pausa" : "Spela"} onClick={vaxla} className="group absolute inset-0 grid place-items-center">
          <span className={cn("grid size-8 place-items-center rounded-full bg-black/55 text-white transition-opacity [&_svg]:size-4", spelar ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "opacity-100")}>
            {spelar ? <Pause /> : <Play />}
          </span>
        </button>
      )}
    </>
  );
}

/**
 * De tre valen för en sak, Förval, Variant och Bort: ett klick på det som redan är valt tar bort valet. Medan onVal sparar är
 * knapparna upptagna, och ett nej står i ord under dem.
 */
export function ValKnappar({ val, onVal, className }: { val: Val | null; onVal: (val: Val | null) => Promise<unknown>; className?: string }) {
  const [sparar, setSparar] = useState<Val | null>(null);
  const [fel, setFel] = useState<string | null>(null);
  const { knappar } = radensVisning({ aktuell: true, val });
  const valj = async (klick: Val) => {
    setSparar(klick);
    setFel(null);
    try {
      await onVal(nastaVal(val, klick));
    } catch (e) {
      setFel(e instanceof Error ? e.message : String(e));
    } finally {
      setSparar(null);
    }
  };
  return (
    <div aria-busy={sparar ? true : undefined} className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div role="group" aria-label="Valet" className="flex flex-wrap items-center gap-1">
        {knappar.map((k) => (
          <button
            key={k.val}
            type="button"
            aria-pressed={k.tryckt}
            disabled={sparar !== null}
            title={k.titel}
            onClick={() => void valj(k.val)}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors duration-150 disabled:cursor-wait",
              k.tryckt ? PA[k.val] : "border-line-strong text-dim not-disabled:hover:border-line-hi not-disabled:hover:text-ink",
              sparar !== null && sparar !== k.val && "opacity-50",
            )}
          >
            {sparar === k.val ? <Spinner size="sm" label="Sparar" /> : null}
            {k.ord}
          </button>
        ))}
      </div>
      {fel ? (
        <p role="alert" className="text-xs text-[#ef8b8b]">
          {fel}
        </p>
      ) : null}
    </div>
  );
}

export function ValRad({
  namn,
  om,
  aktuell,
  media,
  tom,
  onForstora,
  val,
  forvalet,
  onVal,
  className,
}: {
  /** Det som valet gäller, som han ser det. */
  namn: ReactNode;
  /** Det lilla under namnet (var saken kommer ifrån, längden). */
  om?: ReactNode;
  /** Om saken är gjord efter dagens rörelse; annars säger raden det. */
  aktuell: boolean;
  /** En liten film eller bild; utan adress en tom ruta. */
  media?: ValRadMedia | null;
  /** Det den tomma rutan säger (varför ingen film finns); utan ord en filmikon. */
  tom?: ReactNode;
  /** Visar filmen eller bilden stort; ges den inte spelar ett klick filmen på plats. */
  onForstora?: () => void;
  /** Det nuvarande valet; null när saken är oklassad. */
  val: Val | null;
  /** När saken är den som spelas i sin sekvens: hans förval eller det automatiska; annars utelämnat. */
  forvalet?: Forvalet | null;
  /** Sparar valet (null tar bort det); kastar med orden som ska stå på raden när det inte gick. */
  onVal: (val: Val | null) => Promise<unknown>;
  className?: string;
}) {
  const { marke, forvalet: forvaletsOrd } = radensVisning({ aktuell, val, forvalet });
  return (
    <div
      className={cn(
        // Bilden till vänster; i en smal ruta står knapparna under bilden och namnet, annars under namnet.
        "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-md border p-2 transition-colors sm:gap-y-1.5",
        val === "forval" ? "border-brass/40 bg-brass/5" : forvalet === "automatiskt" ? "border-dashed border-brass/40 bg-surface" : "border-line bg-surface",
        className,
      )}
    >
      <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-sm bg-well sm:row-span-2 sm:w-40">
        {media?.sort === "film" ? (
          <LitenFilm src={media.src} forstora={onForstora} />
        ) : media?.sort === "bild" ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={media.src} alt="" loading="lazy" className="size-full object-contain" />
            {onForstora ? <Forstora onClick={onForstora} /> : null}
          </>
        ) : tom ? (
          <span className="grid size-full place-items-center px-1.5 text-center text-2xs leading-tight text-faint sm:text-xs">{tom}</span>
        ) : (
          <span aria-hidden className="grid size-full place-items-center text-line-hi [&_svg]:size-5">
            <Film />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 sm:self-end">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 text-sm font-medium text-ink">{namn}</span>
          {forvaletsOrd ? <Badge tone={forvalet === "ditt" ? "brass" : "neutral"}>{forvaletsOrd}</Badge> : null}
          {/* I en smal rad bryts märket i stället för att sticka ut över radens kant. */}
          {marke ? <Badge tone="remark" className="max-w-full max-sm:h-auto max-sm:rounded-sm max-sm:py-0.5 max-sm:whitespace-normal">{marke}</Badge> : null}
        </div>
        {om ? <span className="text-xs text-dim tabular-nums">{om}</span> : null}
      </div>
      <ValKnappar val={val} onVal={onVal} className="col-span-2 sm:col-span-1 sm:col-start-2 sm:self-start" />
    </div>
  );
}
