"use client";

// <ProofGrid proofs={list} notes={notes} cards={cards} onRemoved={read} />: the proof folders as cards, in
// groups by area (lib/proof-areas.ts: Rörelser, Ansikte och händer, Filmer, Bord och kamera, Avatarer, Studion, and those
// without one last), newest first within a group, and a search field. Over them how many proofs there are, how many are
// without his verdict, how many a card in Beslut asks about, and how much room they take. A card: a still, the title (with
// a second line that tells it apart where another proof has the same title), how many films and pictures, how many places Jakob has said something about, where it
// stands for him (lib/proof-areas.ts standing) and its size; and "Radera provet", which asks first, the same question as
// Biblioteket's (components/bibliotek/RaderaFraga.tsx), and then deletes the proof from the disk on his click, no trash
// (lagret/radera.ts). His notes are never removed with it.
import { Film, MessageSquare, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Proof } from "../../lib/api.ts";
import { RaderaFraga } from "../bibliotek/RaderaFraga";
import { countLine, coverOf, matchProof, proofDay, proofHref, proofTitle, sortProofs } from "../../lib/proofs.ts";
import { splitLabel } from "../../lib/verdict.ts";
import { notesOn, type ShownNote } from "../../lib/proof-notes.ts";
import { byArea, proofBytes, sizeWord, reviewState, telling, type ReviewState } from "../../lib/proof-areas.ts";
import { EmptyState, IconButton, TextField, cn } from "../ui";
import { ProofStill } from "./ProofStill";

const STANDING_TONE = { waiting: "bg-brass/90 text-brass-ink", done: "bg-godkand/25 text-[#8fdcb2]", neutral: "bg-black/65 text-soft" };

type Card = { proof?: string; answer: unknown };

/** A proof as a card; without onRemove (the start page) it has no delete button. */
export function ProofCard({ proof, said, stand, shared, onRemove }: { proof: Proof; said: number; stand: ReviewState; shared: boolean; onRemove?: (p: Proof) => void }) {
  const cover = coverOf(proof);
  const films = proof.files.filter((f) => f.kind === "video").length;
  const { name: title, rest } = splitLabel(proofTitle(proof));
  const second = telling(proof, rest, shared);
  const day = proofDay(proof);
  return (
    <div className="group relative h-full">
      <Link
        href={proofHref(proof.id, stand.next)}
        className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-inset transition-[border-color,background-color] duration-150 hover:border-line-strong hover:bg-raised/50 focus-visible:outline-offset-2"
      >
        <div className="relative">
          <ProofStill cover={cover} fps={cover?.kind === "video" ? cover.fps : undefined} className="aspect-16/10 transition-[filter] duration-200 group-hover:brightness-110" />
          <span className={cn("pointer-events-none absolute left-2 top-2 rounded-xs px-1.5 py-0.5 text-2xs font-medium backdrop-blur-sm", STANDING_TONE[stand.tone])}>
            {stand.label}
          </span>
          <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-xs bg-black/65 px-1.5 py-0.5 text-2xs font-medium text-ink backdrop-blur-sm">
            {films ? <><Film className="size-3" /> {films} ·</> : null} {sizeWord(proofBytes(proof))}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-1.5 px-3.5 pb-3 pt-2.5">
          <span className="line-clamp-2 text-sm font-semibold leading-5 text-ink" title={proofTitle(proof)}>
            {title}
          </span>
          {second ? <span className="line-clamp-2 text-xs leading-4 text-dim">{second}</span> : null}
          <span className="mt-auto flex items-center gap-2 text-xs text-faint">
            <span className="truncate">{[countLine(proof), day].filter(Boolean).join(" · ")}</span>
            <span className="ml-auto flex shrink-0 items-center gap-2">
              {said ? (
                <span title={`Du har sagt något om ${said === 1 ? "en sak" : `${said} saker`} i provet`} className="inline-flex items-center gap-0.5 font-medium tabular-nums text-brass-hi [&_svg]:size-3">
                  <MessageSquare /> {said}
                </span>
              ) : null}
            </span>
          </span>
        </div>
      </Link>
      {onRemove ? (
        <IconButton
          label="Radera provet"
          icon={<Trash2 />}
          size="sm"
          onClick={() => onRemove(proof)}
          className="absolute right-2 top-2 bg-black/60 text-soft opacity-0 backdrop-blur-sm transition-opacity hover:text-[#ef8b8b] focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100"
        />
      ) : null}
    </div>
  );
}

export function ProofGrid({ proofs, notes, cards, onRemoved }: { proofs: readonly Proof[]; notes: readonly ShownNote[]; cards: readonly Card[]; onRemoved: () => void }) {
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const [asking, setAsking] = useState<Proof | null>(null);
  const sorted = useMemo(() => sortProofs(proofs), [proofs]);
  const standings = useMemo(() => new Map(sorted.map(p => [p.id, reviewState(p, cards, notes)])), [sorted, cards, notes]);
  const waiting = sorted.filter(p => standings.get(p.id)!.waiting);
  const shown = (all || query.trim() ? sorted : waiting).filter(p => matchProof(p, query));
  // A title more than one proof has ("Standarddockan" five times): those cards get a second line that tells them apart.
  const titles = useMemo(() => { const n = new Map<string, number>(); for (const p of proofs) { const t = splitLabel(proofTitle(p)).name; n.set(t, (n.get(t) ?? 0) + 1); } return n; }, [proofs]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <div role="group" aria-label="Visa prov" className="flex gap-1">
          {[{value: false, text: `Att bedöma (${waiting.length})`}, {value: true, text: `Alla prov (${proofs.length})`}].map(option =>
            <button type="button" key={option.text} aria-pressed={option.value === all && !query.trim()}
              onClick={() => { setAll(option.value); setQuery(""); }}
              className={cn("rounded-sm border border-line px-3 py-1.5 text-sm", option.value === all && !query.trim() ? "border-brass text-brass-hi" : "text-dim")}>{option.text}</button>)}
        </div>
        <TextField
          aria-label="Sök bland proven"
          placeholder="Sök: titel, mapp eller ord i beskrivningen"
          icon={<Search />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          wrapperClassName="w-[380px] max-w-full"
        />
        <span className="text-sm text-faint tabular-nums">
          {query.trim() ? `${shown.length} sökträffar i alla prov` : null}
        </span>
      </div>
      {shown.length ? (
        byArea(shown).map((group) => (
          <section key={group.word} className="flex flex-col gap-3">
            <h2 className="flex items-baseline gap-2 text-sm font-semibold uppercase tracking-widest text-faint">
              {group.word}
              <span className="text-xs font-normal normal-case tracking-normal">
                {group.proofs.length} prov · {sizeWord(group.proofs.reduce((s, p) => s + proofBytes(p), 0))}
              </span>
            </h2>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
              {group.proofs.map((p) => (
                <li key={p.id}>
                  <ProofCard proof={p} said={notesOn(notes, p.id)} stand={standings.get(p.id)!} shared={(titles.get(splitLabel(proofTitle(p)).name) ?? 0) > 1} onRemove={setAsking} />
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <EmptyState compact title={query.trim() ? "Inget prov matchar" : "Du är klar med bedömningarna"}>
          {query.trim() ? "Prova ett annat ord." : "Dina tidigare svar och jämförelser finns under Alla prov."}
        </EmptyState>
      )}
      <RaderaFraga id={asking ? `domen/prov/${asking.id}` : null} onClose={() => setAsking(null)} onDone={() => { setAsking(null); onRemoved(); }} />
    </div>
  );
}
