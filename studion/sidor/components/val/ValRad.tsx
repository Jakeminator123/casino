"use client";

// <ValRad namn="Tagning 1" om="Danilo · 1,3 s" aktuell={false} media={{src, sort: "film"}} val="forval" onVal={spara} />
// En rad med tre val för en sak i en sekvens: Förval, Variant och Bort (lib/valrad.ts). Raden vet inget om var saken kommer
// ifrån (en persons klipp, grunddockans rörelser, dockans inspelningar): den visar namnet, det lilla under det, märket när
// saken inte är aktuell (också på ett förval), en liten film eller bild när en adress finns, och de tre knapparna. Ett klick
// på det som redan är valt tar bort valet. onVal sparar: medan dess löfte väntar är raden upptagen, och ett nej (ett kastat
// Error) står i ord på raden, inte som en ruta över sidan. Det sparade valet kommer tillbaka genom val.
import { Film, Pause, Play } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { nastaVal, radensVisning, type Val } from "@/lib/valrad";
import { Badge, Spinner, cn } from "../ui";

/** Det raden kan spela eller visa: en film (spelas i en slinga vid ett klick) eller en bild. */
export type ValRadMedia = { src: string; sort: "film" | "bild" };

const PA: Record<Val, string> = {
  forval: "border-brass/60 bg-brass/14 text-brass-hi",
  variant: "border-variant/55 bg-variant/12 text-[#9db3f8]",
  bort: "border-underkand/55 bg-underkand/12 text-[#ef8b8b]",
};

function LitenFilm({ src }: { src: string }) {
  const film = useRef<HTMLVideoElement>(null);
  const [spelar, setSpelar] = useState(false);
  return (
    <>
      <video ref={film} src={src} muted loop playsInline preload="metadata" onPlay={() => setSpelar(true)} onPause={() => setSpelar(false)} className="size-full object-contain" />
      <button
        type="button"
        aria-label={spelar ? "Pausa" : "Spela"}
        onClick={() => {
          const v = film.current;
          if (!v) return;
          if (v.paused) void v.play().catch(() => setSpelar(false));
          else v.pause();
        }}
        className="group absolute inset-0 grid place-items-center"
      >
        <span className={cn("grid size-8 place-items-center rounded-full bg-black/55 text-white transition-opacity [&_svg]:size-4", spelar ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "opacity-100")}>
          {spelar ? <Pause /> : <Play />}
        </span>
      </button>
    </>
  );
}

export function ValRad({
  namn,
  om,
  aktuell,
  media,
  val,
  onVal,
  className,
}: {
  /** Det som valet gäller, som han ser det. */
  namn: ReactNode;
  /** Det lilla under namnet (källan, längden). */
  om?: ReactNode;
  /** Om saken är gjord efter dagens rörelse; annars säger raden det. */
  aktuell: boolean;
  /** En liten film eller bild; utan adress en tom ruta. */
  media?: ValRadMedia | null;
  /** Det nuvarande valet; null när saken är oklassad. */
  val: Val | null;
  /** Sparar valet (null tar bort det); kastar med orden som ska stå på raden när det inte gick. */
  onVal: (val: Val | null) => Promise<unknown>;
  className?: string;
}) {
  const [sparar, setSparar] = useState<Val | null>(null);
  const [fel, setFel] = useState<string | null>(null);
  const { marke, knappar } = radensVisning({ aktuell, val });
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
    <div
      aria-busy={sparar ? true : undefined}
      className={cn(
        // Bilden till vänster; i en smal ruta står knapparna under bilden och namnet, annars under namnet.
        "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-md border p-2 transition-colors sm:gap-y-1.5",
        val === "forval" ? "border-brass/40 bg-brass/5" : "border-line bg-surface",
        className,
      )}
    >
      <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-sm bg-well sm:row-span-2 sm:w-40">
        {media?.sort === "film" ? (
          <LitenFilm src={media.src} />
        ) : media?.sort === "bild" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={media.src} alt="" loading="lazy" className="size-full object-contain" />
        ) : (
          <span aria-hidden className="grid size-full place-items-center text-line-hi [&_svg]:size-5">
            <Film />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:self-end">
        <span className="min-w-0 text-sm font-medium text-ink">{namn}</span>
        {om ? <span className="text-xs text-dim tabular-nums">{om}</span> : null}
        {/* I en smal rad bryts märket i stället för att sticka ut över radens kant. */}
        {marke ? <Badge tone="remark" className="max-w-full max-sm:h-auto max-sm:rounded-sm max-sm:py-0.5 max-sm:whitespace-normal">{marke}</Badge> : null}
      </div>
      <div className="col-span-2 flex min-w-0 flex-col gap-1.5 sm:col-span-1 sm:col-start-2 sm:self-start">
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
    </div>
  );
}
