"use client";

// const waiting = useProofsWaiting(): how many proofs are without his word (lib/proof-areas.ts withoutHisWord: no verdict,
// no note and no answered card in Beslut), one read for every part of the studio that shows it: the menu's count beside
// Granska and the start page. The proofs and his notes are read when the first of them is on screen, every minute while
// the tab is visible and at once when the tab is shown again; refreshProofsWaiting() reads them after he has said his
// word or removed a proof, so that the count follows at once. A failed read keeps the last count.
import { useMemo, useSyncExternalStore } from "react";
import { getProofs } from "../../lib/api.ts";
import { reviewState } from "../../lib/proof-areas.ts";
import type { Choice } from "../../lib/proof-notes.ts";
import { getProofNotes } from "../../lib/proof-notes.ts";
import { useDecisions } from "../decisions/useDecisions";

type Read = { proofs: {id: string; takes: string[] | null; files: {name: string}[]}[]; notes: {proof: string; file: string | null; choice: Choice | null}[] };

const EMPTY: Read = { proofs: [], notes: [] };
const EVERY = 60000;
let state: Read = EMPTY;
let reading: Promise<void> | null = null;
let again = false;
let timer: number | null = null;
const listeners = new Set<() => void>();

/**
 * Reads the proofs and his notes again; the state changes only when something did. Asked for while a read is under way
 * (it may have started before his word was saved), one more read follows it.
 */
export function refreshProofsWaiting(): Promise<void> {
  if (reading) {
    again = true;
    return reading;
  }
  const mine = Promise.all([getProofs(), getProofNotes()])
    .then(
      ([proofs, notes]) => {
        const next: Read = { proofs: proofs.proofs.map(p => ({id: p.id, takes: p.takes, files: p.files.map(f => ({name: f.name}))})), notes: notes.notes.map(({proof, file, choice}) => ({proof, file, choice})) };
        if (JSON.stringify(next) === JSON.stringify(state)) return;
        state = next;
        for (const listener of listeners) listener();
      },
      () => {},
    )
    .finally(() => {
      reading = null;
      if (again) {
        again = false;
        void refreshProofsWaiting();
      }
    });
  reading = mine;
  return mine;
}

const onShow = () => {
  if (document.visibilityState === "visible") void refreshProofsWaiting();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void Promise.resolve().then(refreshProofsWaiting);
    timer = window.setInterval(onShow, EVERY);
    document.addEventListener("visibilitychange", onShow);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
      document.removeEventListener("visibilitychange", onShow);
    }
  };
}

export function useProofsWaiting(): number {
  const read = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  const cards = useDecisions().answer?.decisions;
  return useMemo(() => read.proofs.filter(p => reviewState(p, cards ?? [], read.notes).waiting).length, [read, cards]);
}
