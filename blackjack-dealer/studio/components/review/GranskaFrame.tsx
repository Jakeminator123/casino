"use client";

// <GranskaFrame status={…} actions={…}>…</GranskaFrame>: Granska's header: the title, what is shown (how many proofs, or
// the open proof's name) and the view's buttons at the right.
import type { ReactNode } from "react";
import { Page } from "../shell";

/**
 * The address with these words set (a value) or taken out (null). null, never history.state: Next marks its own state
 * (__NA) and takes a call that carries it for its own, so useSearchParams would not follow and the view would not change
 * with its address.
 */
export function replaceParams(next: Record<string, string | null>) {
  const p = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(next)) {
    if (value) p.set(key, value);
    else p.delete(key);
  }
  const query = p.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
}

export function GranskaFrame({ status, actions, children }: { status?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <Page title="Granska" actions={actions} status={status ? <span className="min-w-0 truncate">{status}</span> : undefined}>
      {children}
    </Page>
  );
}
