"use client";

// The menu, the column on the left of every view. From the top: the studio's mark and name, the views in the order of the
// chain with the part of the chain over a group in a wide window, the active one marked and a count where it helps (the
// proofs without his word beside Granska), then Beslut and Ordlista, and last whether the server answers.
//
// One row is drawn in two ways (app/globals.css, --breakpoint-rail): in a window wide enough, an icon and a word on a line
// with the count at its right end; in a narrow window or on a phone, the icon with a small word under it.
import { Archive, BookOpen, Box, Clapperboard, Club, House, ListChecks, PersonStanding, Ruler, ScanEye, SquareSplitHorizontal, Users, Workflow } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentType } from "react";
import { waitingCount } from "../../lib/decisions.ts";
import { useDecisions } from "../decisions/useDecisions";
import { useProofsWaiting } from "../proofs/useProofsWaiting";
import { cn } from "../ui/cn";
import { Tooltip } from "../ui/Tooltip";
import { Glossary } from "./Glossary";

type Icon = ComponentType<{ className?: string }>;
/** A view of the menu; `group` is the part of the chain it belongs to, written over its first row in a wide window. */
type View = { href: string; label: string; hint: string; icon: Icon; group?: string; /** The word in a narrow window, where the label does not fit. */ short?: string };

// The menu follows the chain from a picture to a film (the root PROJEKTET.md, the start page's lib/start.ts), Jakob
// 2026-11-27: the studio is the entry to the whole project. Start first; then the doll that plays the motion, the films
// made from it and judged, and the measures everything stands on. The game came in as its own view on 2026-12-03 (Spelet, under Scenen).
export const VIEWS: readonly View[] = [
  { href: "/", label: "Start", hint: "Kedjan från bild till film och alla verkstäder, och det som väntar på dig", icon: House },
  { href: "/avatarer/", label: "Avatarer", hint: "Personerna: bilderna av var och en, måtten ur dem och hur långt en ny dealer har kommit", icon: Users, group: "Förlagan" },
  { href: "/dockan/", label: "Dockan", hint: "Dockans editor: grunddockans rörelser spelas, justeras och filmas", icon: PersonStanding },
  // Karta is Schemat: the dolls' anchors, stages and motions with what exists for each.
  { href: "/karta/", label: "Karta", hint: "Rörelseschemat: ankarena, rörelserna och vad som finns för varje docka", icon: Workflow },
  { href: "/bestall/", label: "Beställ", short: "Beställ", hint: "De betalda anropen hos Runway: pris och dag, saldot och agenternas dag", icon: Clapperboard, group: "Filmerna" },
  // Granska is the proofs; the count beside it is the proofs without his word.
  { href: "/granska/", label: "Granska", hint: "Proven: filmer och bilder som väntar på dig", icon: ScanEye },
  { href: "/matt/", label: "Mått", hint: "Alla mått ur koden: kameror, bord, kortplatser, dockor och rörelser, bredvid livebordet", icon: Ruler, group: "Grunden" },
  { href: "/scenen/", label: "Scenen", hint: "Bordet, skon och rummet i 3D: byt utseende, spara det under ett namn och välj ett sparat", icon: Box },
  // Spelet (2026-12-03, step 4 of PROJEKTET.md): the game engine plays, and the dealer's clips follow through the anchors.
  { href: "/spelet/", label: "Spelet", hint: "Ett blackjackbord: spelmotorn delar ut, och dealerns klipp följer med genom ankarena, med det som saknas i rött", icon: Club },
  { href: "/spegla/", label: "Spegla", hint: "Vår vy lagd på Youtubefilmen som livebordet är mätt ur, ruta för ruta", icon: SquareSplitHorizontal },
  // Biblioteket (2026-11-27): allt som lagras i repot, per slag, med var det används, och raderingen på hans klick.
  { href: "/bibliotek/", label: "Biblioteket", hint: "Allt som lagras: filmer, figurer, bilder, prov och resten, med storlek och var det används; radera på riktigt", icon: Archive },
];

/** Where the mark at the top leads: the start page. */
const HOME = "/";

/** What waits for Jakob's answer. */
export const DECISIONS_VIEW: View = { href: "/beslut/", label: "Beslut", hint: "Det som väntar på ditt svar: ett kort per sak", icon: ListChecks };

const trim = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

/** The view an address belongs to ("/jamfor/" belongs to none). */
export function activeView(pathname: string | null): string | null {
  const here = trim(pathname ?? "/");
  return VIEWS.find((view) => trim(view.href) === here)?.href ?? null;
}

function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
      <rect x="8.5" y="5.5" width="15" height="21" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" transform="rotate(-8 16 16)" />
      <path d="M16 11.2 19.6 16 16 20.8 12.4 16Z" fill="currentColor" transform="rotate(-8 16 16)" />
    </svg>
  );
}

/**
 * A row of the menu, whatever it is (a view's link, a button, a page beside the studio): narrow first, then wide. Narrow,
 * the rows are low enough for the whole menu to fit a window 768 high (a laptop) without the list scrolling.
 */
const row = (on: boolean) =>
  cn(
    "group relative mx-2 flex flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-center transition-colors duration-150 focus-visible:outline-offset-0",
    "rail:mx-3 rail:h-9 rail:flex-row rail:gap-3 rail:px-3 rail:py-0 rail:text-left",
    on ? "bg-raised text-ink shadow-inset" : "text-dim hover:bg-raised/60 hover:text-ink",
  );

/** What a row holds: the brass mark of the active one, the icon, the word and a count. */
function RowBody({ icon: Icon, label, short, on = false, count, tone = "neutral" }: { icon: Icon; label: string; short?: string; on?: boolean; count?: string | null; tone?: "brass" | "neutral" }) {
  return (
    <>
      {on ? <span aria-hidden className="absolute -left-2 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brass rail:-left-3" /> : null}
      <Icon className={cn("size-5 shrink-0 transition-colors duration-150 rail:size-[18px]", on ? "text-brass" : "text-faint group-hover:text-ink")} />
      <span className="max-w-full text-[11px] font-medium leading-[13px] rail:min-w-0 rail:flex-1 rail:truncate rail:text-sm rail:leading-5">
        {short ? <><span className="rail:hidden">{short}</span><span className="hidden rail:inline">{label}</span></> : label}
      </span>
      {count ? (
        <span
          className={cn(
            "absolute right-1.5 top-1 h-4 min-w-4 rounded-full px-1 text-center text-[10px] font-semibold leading-4 tabular-nums",
            "rail:static rail:h-5 rail:min-w-5 rail:px-1.5 rail:text-2xs rail:leading-5",
            tone === "brass" ? "bg-brass text-brass-ink" : "bg-overlay text-dim",
          )}
        >
          {count}
        </span>
      ) : null}
    </>
  );
}

function ViewRow({ view, active, count, tone }: { view: View; active: boolean; count?: string | null; tone?: "brass" | "neutral" }) {
  return (
    <Tooltip content={view.hint} side="right">
      <Link href={view.href} aria-current={active ? "page" : undefined} className={row(active)}>
        <RowBody icon={view.icon} label={view.label} short={view.short} on={active} count={count} tone={tone} />
      </Link>
    </Tooltip>
  );
}

const Rule = () => <div aria-hidden className="mx-4 my-2 h-px shrink-0 bg-line rail:mx-5" />;

export function Rail() {
  const pathname = usePathname();
  const active = activeView(pathname);
  const onDecisions = trim(pathname ?? "/") === trim(DECISIONS_VIEW.href);
  const decisions = useDecisions();
  const waitingDecisions = decisions.answer ? waitingCount(decisions.answer.decisions) : 0;
  const [glossary, setGlossary] = useState(false);
  const proofsWaiting = useProofsWaiting();
  // Whether the server answers, by the one read the menu always makes (Beslut's register): it answers when the read came
  // back, also with a refusal; only a read that never reached it says it does not.
  const reading = decisions.status === "idle" || decisions.status === "loading";
  const offline = decisions.error?.kind === "network";
  const answers = reading ? "Läser…" : offline ? "Servern svarar inte" : "Servern svarar";

  return (
    // min-h-0, and the list scrolls: in a window too low for the menu (a phone) the list scrolls instead of making the whole
    // frame taller than the window, which would cut off the foot of every view.
    <nav aria-label="Vyer" className="flex h-full min-h-0 w-[72px] flex-col border-r border-line bg-surface rail:w-[208px]">
      <Link
        href={HOME}
        aria-label="Dealer Studio, till startsidan"
        className="mx-2 mt-2.5 flex shrink-0 items-center justify-center gap-2.5 rounded-lg py-1.5 text-brass transition-colors hover:bg-raised/60 rail:mx-3 rail:justify-start rail:px-2"
      >
        <Mark />
        <span className="hidden font-display text-md font-semibold tracking-[-0.01em] text-ink rail:block">Dealer Studio</span>
      </Link>
      <Rule />
      {/* The views scroll when the window is low; the thin scrollbar (app/globals.css) shows that there is more. */}
      <ul className="flex min-h-0 flex-col gap-0.5 overflow-y-auto">
        {VIEWS.map((view) => (
          <li key={view.href}>
            {view.group ? (
              <>
                <div aria-hidden className="mx-4 my-1 h-px bg-line rail:hidden" />
                <span className="hidden px-6 pb-1 pt-3 text-2xs font-semibold uppercase tracking-widest text-faint rail:block">{view.group}</span>
              </>
            ) : null}
            <ViewRow view={view} active={active === view.href} count={view.href === "/granska/" && proofsWaiting > 0 ? String(proofsWaiting) : null} tone="brass" />
          </li>
        ))}
      </ul>
      {/* The foot never scrolls: Beslut's count stays in sight in any window, and no view moves. */}
      <div className="mt-auto flex shrink-0 flex-col gap-0.5 pb-2 pt-2">
        <ViewRow view={DECISIONS_VIEW} active={onDecisions} count={waitingDecisions > 0 ? String(waitingDecisions) : null} tone="brass" />
        <Tooltip content="Ordlista: studions ord och deras andra namn" side="right">
          <button type="button" onClick={() => setGlossary(true)} aria-haspopup="dialog" className={cn(row(false), "w-auto")}>
            <RowBody icon={BookOpen} label="Ordlista" />
          </button>
        </Tooltip>
        <Glossary open={glossary} onOpenChange={setGlossary} />
        <Rule />
        <Tooltip content={offline ? (decisions.error?.message ?? answers) : answers} side="right">
          <span role="status" aria-label={answers} className="mx-2 flex items-center justify-center gap-3 rounded-lg py-1 rail:mx-3 rail:justify-start rail:px-3">
            <span className="grid size-[18px] shrink-0 place-items-center">
              <span
                className={cn(
                  "size-2 rounded-full",
                  reading ? "animate-pulse bg-vantar" : offline ? "bg-underkand shadow-[0_0_0_3px_rgb(224_108_108/0.2)]" : "bg-godkand shadow-[0_0_0_3px_rgb(79_178_127/0.16)]",
                )}
              />
            </span>
            <span className={cn("hidden text-xs rail:block", offline ? "text-[#ef8b8b]" : "text-faint")}>{answers}</span>
          </span>
        </Tooltip>
      </div>
    </nav>
  );
}
