"use client";

// Beställ (/bestall/): the paid calls to Runway, read from the shared ledger (lib/calls.ts, GET /api/anrop). Over them
// three numbers: the last balance known, what is left of the agents' day under the standing mandate, and how many calls
// are placed and wait to be collected. Then every call, newest first, a day at a time (the older days folded): what it was
// for, in words without file names, what it made, when, and what it cost. The page only reads, when it opens and when its tab comes back into view: nothing here places,
// approves or pays a call.
import { ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { asApiError, getPaidCalls, type ApiError } from "../../lib/api.ts";
import { KIND_WORD, ON_WORD, STATE_TONE, STATE_WORD, accountWord, byDay, credits, dayWord, modelWord, plainWhat, timeWord, totalCredits, waitingCalls, type PaidCall, type PaidCalls, type PaidDay } from "../../lib/calls.ts";
import { formatDay } from "../../lib/names.ts";
import { Page } from "../shell";
import { Badge, EmptyState, ErrorState, Skeleton, cn } from "../ui";

type State = { status: "loading" } | { status: "ready"; answer: PaidCalls } | { status: "error"; error: ApiError };

/** The agents' day in a number and a few words. */
function dayNumber(day: PaidDay): { tal: string; ord: string; title?: string } {
  if (day.status === "missing") return { tal: "–", ord: "agenterna har ingen fullmakt" };
  if (day.status === "unreadable") return { tal: "0", ord: "kvar för agenterna i dag" };
  if (day.status === "off") return { tal: "0", ord: "betalda anrop är avstängda" };
  return {
    tal: credits(day.left),
    ord: `kvar av agenternas ${credits(day.perDay ?? 0)} i dag`,
    title: `Agenterna lägger själva anrop på högst ${credits(day.askAbove ?? 0)} krediter; större frågar dig.`,
  };
}

function CallRow({ call }: { call: PaidCall }) {
  // The account only where it is not the casino's own (the balance over the list names it). The description without file
  // names (studion/AGENTS.md, "Vanlig svenska i studion"), whole on hover where the row cuts it.
  const facts = [call.profile ? accountWord(call.profile) : null, KIND_WORD[call.kind], call.model ? modelWord(call.model) : null, timeWord(call.at), ON_WORD[call.on]].filter(Boolean).join(" · ");
  const what = plainWhat(call.what) || modelWord(call.name.replaceAll("-", " "));
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 px-4 py-2.5" title={what}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-sm text-ink">{what}</span>
        <span className="truncate text-xs text-faint">{facts}</span>
      </div>
      {call.state === "hamtad" ? <span /> : <Badge tone={STATE_TONE[call.state]}>{STATE_WORD[call.state]}</Badge>}
      <span
        title={call.settled ? undefined : "Priset anropet lades för; Runways eget tal är inte känt än."}
        className={cn("w-16 text-right text-sm tabular-nums", call.settled ? "text-ink" : "text-dim")}
      >
        {credits(call.credits)}
      </span>
    </li>
  );
}

export function CallsView() {
  const [state, setState] = useState<State>({ status: "loading" });

  const read = useCallback(async () => {
    try {
      setState({ status: "ready", answer: await getPaidCalls() });
    } catch (error) {
      setState((s) => (s.status === "ready" ? s : { status: "error", error: asApiError(error, "De betalda anropen") }));
    }
  }, []);
  useEffect(() => {
    void read();
    const seen = () => {
      if (document.visibilityState === "visible") void read();
    };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [read]);

  if (state.status === "loading")
    return (
      <Page title="Beställ">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-20" />
          <Skeleton className="h-64" />
        </div>
      </Page>
    );
  if (state.status === "error")
    return (
      <Page title="Beställ">
        <ErrorState title="De betalda anropen kunde inte läsas" error={state.error} onRetry={() => void read()} />
      </Page>
    );

  const { calls, balance, mandate, readable } = state.answer;
  const day = dayNumber(mandate);
  const numbers: { tal: string; ord: string; title?: string }[] = [
    balance ? { tal: credits(balance.credits), ord: ["krediter kvar · " + accountWord(balance.profile), formatDay(balance.at)].filter(Boolean).join(" · ") } : { tal: "–", ord: "saldot är inte avläst" },
    day,
    { tal: String(waitingCalls(calls)), ord: "väntar på att hämtas" },
  ];

  return (
    <Page title="Beställ" status={calls.length ? <span className="tabular-nums">{calls.length} betalda anrop · {credits(totalCredits(calls))} krediter</span> : null}>
      <div className="flex flex-col gap-8">
        {!readable ? (
          <section aria-label="Liggaren kunde inte läsas" className="rounded-lg border border-[#ef8b8b]/60 bg-raised p-4 text-sm leading-5">
            <p className="font-medium text-ink">Liggaren över betalda anrop kunde inte läsas</p>
            <p className="text-soft">Agenterna lägger inga anrop själva förrän den går att läsa.</p>
          </section>
        ) : null}
        <section aria-label="Talen" className="grid gap-3 sm:grid-cols-3">
          {numbers.map((x) => (
            <div key={x.ord} title={x.title} className="flex items-baseline gap-2 rounded-lg border border-line bg-surface px-4 py-3">
              <span className="font-display text-2xl font-semibold tabular-nums text-ink">{x.tal}</span>
              <span className="text-sm text-dim">{x.ord}</span>
            </div>
          ))}
        </section>

        {/* The newest day open, and a day with a call that waits to be collected; the older days folded under their sums. */}
        {byDay(calls).map((group, i) => (
          <details key={group.day} open={i === 0 || group.calls.some((c) => c.state === "lagd")} className="group/dag">
            <summary className="w-fit cursor-pointer list-none text-faint hover:text-soft [&::-webkit-details-marker]:hidden">
              {/* The day stays a heading inside the fold, so a screen reader still moves from day to day. */}
              <h2 className="flex items-baseline gap-2 text-sm font-semibold uppercase tracking-widest">
                <ChevronRight aria-hidden className="size-3.5 translate-y-0.5 transition-transform duration-150 group-open/dag:rotate-90" />
                {dayWord(group.day)}
                <span className="text-xs font-normal normal-case tracking-normal tabular-nums">
                  {group.calls.length} anrop · {credits(group.credits)} krediter
                </span>
              </h2>
            </summary>
            <ul className="mt-3 flex flex-col divide-y divide-line rounded-lg border border-line bg-surface shadow-inset">
              {group.calls.map((call) => (
                <CallRow key={`${call.name}@${call.at}`} call={call} />
              ))}
            </ul>
          </details>
        ))}
        {readable && !calls.length ? <EmptyState title="Inga betalda anrop ännu" /> : null}
      </div>
    </Page>
  );
}
