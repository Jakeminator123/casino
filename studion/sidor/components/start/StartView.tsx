"use client";

// Start (/): the studio as the entry to the whole project (Jakob 2026-11-27: "att vår 'studio' blir som grunden i roten
// av projektet"). From the top: what waits for his word, as the proofs themselves (a still, a title, where it stands,
// the same card as Granska's) and the cards in Beslut; the chain from a picture to a film (the root PROJEKTET.md) on one
// row, with the workshops that do each step; and the newest proofs he has already answered, to go back to. The
// workshops themselves are the menu's (studion/AGENTS.md, "En väg för varje sak"); what each is for is in the glossary
// ("Studion visar, den förklarar inte").
import { ArrowRight, ListChecks } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getProofs, type Proof } from "../../lib/api.ts";
import { waitingCount } from "../../lib/decisions.ts";
import { reviewState } from "../../lib/proof-areas.ts";
import { notesOn } from "../../lib/proof-notes.ts";
import { PROOFS_HREF, proofTitle, sortProofs } from "../../lib/proofs.ts";
import { START_CHAIN } from "../../lib/start.ts";
import { splitLabel } from "../../lib/verdict.ts";
import { useDecisions } from "../decisions/useDecisions";
import { useProofNotes } from "../proofs/NoteBar";
import { ProofCard } from "../proofs/ProofGrid";
import { Page } from "../shell";
import { Badge, Skeleton } from "../ui";

/** How many answered proofs the page shows under "Senast i Granska". */
const RECENT = 4;

function Heading({ children, more }: { children: string; more?: { href: string; text: string } }) {
  return (
    <div className="flex items-baseline gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-faint">{children}</h2>
      {more ? (
        <Link href={more.href} className="ml-auto inline-flex items-center gap-1 text-sm text-dim transition-colors hover:text-brass-hi">
          {more.text} <ArrowRight className="size-3.5" />
        </Link>
      ) : null}
    </div>
  );
}

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4";

export function StartView() {
  const decisions = useDecisions();
  const notes = useProofNotes();
  // A failed read keeps what was read before; with nothing read yet the page says so, never "Inget väntar".
  const [proofs, setProofs] = useState<Proof[] | null>(null);
  const [failed, setFailed] = useState(false);
  const read = useCallback(
    () => getProofs().then((list) => { setProofs(Array.isArray(list.proofs) ? list.proofs : []); setFailed(false); }, () => setFailed(true)),
    [],
  );
  useEffect(() => {
    void read();
    const seen = () => {
      if (document.visibilityState === "visible") void read();
    };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [read]);

  const cards = decisions.answer?.decisions;
  const waitingCards = cards ? waitingCount(cards) : 0;
  const { waiting, recent, shared } = useMemo(() => {
    const sorted = sortProofs(proofs ?? []);
    const states = new Map(sorted.map((p) => [p.id, reviewState(p, cards ?? [], notes.notes)]));
    const titles = new Map<string, number>();
    for (const p of sorted) { const t = splitLabel(proofTitle(p)).name; titles.set(t, (titles.get(t) ?? 0) + 1); }
    return {
      waiting: sorted.filter((p) => states.get(p.id)!.waiting).map((p) => ({ proof: p, stand: states.get(p.id)! })),
      // Answered: not waiting, and he has said something on it (a comparison he was never asked about is not his).
      recent: sorted.filter((p) => !states.get(p.id)!.waiting && notesOn(notes.notes, p.id) > 0).slice(0, RECENT).map((p) => ({ proof: p, stand: states.get(p.id)! })),
      shared: (p: Proof) => (titles.get(splitLabel(proofTitle(p)).name) ?? 0) > 1,
    };
  }, [proofs, cards, notes.notes]);
  const ready = proofs !== null && notes.ready;
  const unread = (proofs === null && failed) || (!notes.ready && notes.readError);
  const retry = () => { setFailed(false); void read(); notes.retry(); };
  const card =({ proof, stand }: (typeof waiting)[number]) => (
    <li key={proof.id}>
      <ProofCard proof={proof} said={notesOn(notes.notes, proof.id)} stand={stand} shared={shared(proof)} />
    </li>
  );

  return (
    <Page title="Start">
      <div className="flex flex-col gap-9">
        <section className="flex flex-col gap-3">
          <Heading more={waiting.length ? { href: PROOFS_HREF, text: "Till Granska" } : undefined}>Väntar på dig</Heading>
          {unread ? (
            <p role="status" className="rounded-lg border border-line bg-surface px-4 py-3 text-sm text-dim shadow-inset">
              Proven kunde inte läsas.{" "}
              <button type="button" onClick={retry} className="underline hover:text-ink">Försök igen</button>
            </p>
          ) : !ready ? (
            <div className={GRID}>
              {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-60 rounded-lg" />)}
            </div>
          ) : null}
          {/* Beslut is read on its own: its card shows whether or not the proofs could be read. */}
          {(ready && waiting.length) || waitingCards ? (
            <ul className={GRID}>
              {ready ? waiting.map(card) : null}
              {waitingCards ? (
                <li>
                  <Link
                    href="/beslut/"
                    className="group flex h-full min-h-40 flex-col justify-between gap-3 rounded-lg border border-brass/40 bg-surface p-4 shadow-inset transition-colors hover:border-brass hover:bg-raised/50"
                  >
                    <span className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-raised text-brass"><ListChecks className="size-5" /></span>
                      <span className="text-md font-semibold text-ink">Beslut</span>
                      <Badge tone="brass" className="ml-auto">{waitingCards}</Badge>
                    </span>
                    <span className="flex items-center gap-1 text-sm text-dim group-hover:text-brass-hi">
                      {waitingCards === 1 ? "En fråga väntar på ditt svar" : `${waitingCards} frågor väntar på ditt svar`} <ArrowRight className="size-3.5" />
                    </span>
                  </Link>
                </li>
              ) : null}
            </ul>
          ) : ready ? (
            <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm text-dim shadow-inset">Inget väntar på dig just nu.</p>
          ) : null}
        </section>

        <section className="flex flex-col gap-3">
          <Heading>Kedjan</Heading>
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
            {START_CHAIN.map((step) => (
              <li key={step.nr} className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-3 shadow-inset">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-lg font-semibold text-brass tabular-nums">{step.nr}</span>
                  <span className="text-sm font-semibold text-ink">{step.name}</span>
                </div>
                <div className="mt-auto flex flex-wrap gap-1 pt-1">
                  {step.where.map((w) => (
                    <Link key={w.href} href={w.href} className="rounded-full bg-raised px-2 py-0.5 text-2xs text-soft transition-colors hover:bg-overlay hover:text-ink">
                      {w.name}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </section>

        {ready && recent.length ? (
          <section className="flex flex-col gap-3">
            <Heading more={{ href: PROOFS_HREF, text: "Alla prov" }}>Senast i Granska</Heading>
            <ul className={GRID}>{recent.map(card)}</ul>
          </section>
        ) : null}
      </div>
    </Page>
  );
}
