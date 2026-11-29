// Skyddar: hans domar och val – arkiverat spelas aldrig, domen står kvar, och ingen ny Primär väljs åt honom.
// An archived take in the film bank: what the step's films, the counts and Jämför then say (lib/primaries.ts,
// lib/edge-stats.ts, lib/review.ts), the one write (putArchive in lib/api.ts) and his decisions on it (lib/decide.ts).
// Run from blackjack-dealer/: node --test "studio/tests/archive.test.ts"
import test from "node:test";
import assert from "node:assert/strict";
import { buildGraph, type BankData, type BankJob, type MotionRecord } from "../../src/clip-graph.ts";
import { hubDeals } from "../../src/game-director.ts";
import { ApiError, putArchive } from "../lib/api.ts";
import { decide, makePrimary } from "../lib/decide.ts";
import { bankSummary, edgeInfo, isOutright, isSecondary } from "../lib/edge-stats.ts";
import { gameGraph, stepFilms } from "../lib/primaries.ts";
import { choiceEdges } from "../lib/review.ts";
import { primarCount } from "../lib/verdict.ts";

type Review = NonNullable<MotionRecord["review"]>;
type Motion = NonNullable<MotionRecord["motion"]>;
const ARCHIVED = { by: "Jakob", at: "2026-11-18T01:00:00.000Z", where: "Karta" };
const jakob = (extra: Review = {}): Review => ({ decision: "ACCEPTED", userAccepted: true, userReview: "Jakob 2026-11-17: bra.", ...extra });
type Row = [id: string, from: string, to: string, kind: string, review: Review, motion?: Motion];
// Paow at seat 4 (his Primär deal, another he accepted, one still waiting), her returns, the way in, three rests and a talk film,
// and one experiment film. No media: only the records the graph reads.
const ROWS: Row[] = [
  ["paow-ingang-01", "IDLE", "READY", "ENTRY", jakob()],
  ["paow-giv-p4-01", "READY", "P4.C1", "DEAL", jakob({ acceptedAs: "MAIN" })],
  ["paow-giv-p4-02", "READY", "P4.C1", "DEAL", jakob()],
  ["paow-giv-p4-03", "READY", "P4.C1", "DEAL", { decision: "PENDING", inbox: true }],
  ["paow-retur-p4-01", "P4.C1", "READY", "RETURN", jakob()],
  ["paow-retur-vila-p4-01", "P4.C1", "IDLE", "RETURN", jakob({ acceptedAs: "MAIN" })],
  ["paow-vila-lugn-01", "IDLE", "IDLE", "IDLE", jakob({ acceptedAs: "MAIN" }), { idle: { calm: true, weight: 20 } }],
  ["paow-vila-nick-01", "IDLE", "IDLE", "IDLE", jakob(), { idle: { calm: false, weight: 3 } }],
  ["paow-vila-ler-01", "IDLE", "IDLE", "IDLE", jakob(), { idle: { calm: false, weight: 3 } }],
  ["paow-tal-hej-01", "IDLE", "IDLE", "IDLE", jakob(), { idle: { calm: true, weight: 0, onRequest: true } }],
  ["paow-prov-drag-01", "READY-B", "DRAWN", "DEAL", jakob({ acceptedAs: "MAIN" })],
];
function bank(archived: string[] = [], rows: Row[] = ROWS): BankData {
  const jobs: BankJob[] = [], motions: Record<string, MotionRecord> = {}, media: NonNullable<BankData["media"]> = {}, revisions: Record<string, string> = {};
  for (const [id, from, to, kind, review, motion] of rows) {
    jobs.push({ id, kind, target: null, from, to, model: "kling-4", duration: 4, ratio: "auto_1080p", audio: false, promptText: "", first: { file: { path: "a.png", sha256: "a" } }, purpose: "", dealer: "paow" });
    motions[id] = { source: { frames: 120, fps: 30 }, review: archived.includes(id) ? { ...review, archived: ARCHIVED } : review, ...(motion ? { motion } : {}) };
    media[id] = { video: `assets/motions/${id}/source.mp4` };
    revisions[id] = `"${id}"`;
  }
  return { jobs, motions, media, revisions };
}
const DEAL = "READY>P4.C1";
const graphOf = (b: BankData) => buildGraph(b, { dealer: "paow" });

test("a step with an archived Primär: no Primär on the step, the take neither Primär nor secondary nor counted, and still in the step as archived", () => {
  const before = bank(), b = bank(["paow-giv-p4-01"]), g = graphOf(b), game = gameGraph(b, "paow"), hubs = hubDeals(b, "paow");
  const step = stepFilms(b, g, game, DEAL, hubs)!;
  assert.equal(step.primary, null);
  assert.deepEqual(step.secondaries.map((f) => f.take.id), ["paow-giv-p4-02"]);
  assert.equal(step.proposal?.id, "paow-giv-p4-02", "his other approved take is proposed, not chosen");
  assert.equal(step.now.take?.id, "paow-giv-p4-02");
  assert.equal(step.elsewhere, 1, "the waiting take is in Granska; the archived one is not counted there");
  const gone = g.takes["paow-giv-p4-01"];
  assert.deepEqual([isSecondary(gone, game), isOutright(gone), !!game.takes[gone.id]], [false, false, false]);
  // The counts: one Primär less, the step still has a film, and the line's chip counts one secondary.
  assert.equal(primarCount(graphOf(before)).set - primarCount(g).set, 1);
  assert.deepEqual([bankSummary(game, hubs).primary, bankSummary(game, hubs).missing], [bankSummary(gameGraph(before, "paow"), hubs).primary - 1, bankSummary(gameGraph(before, "paow"), hubs).missing]);
  assert.equal(edgeInfo(game, DEAL, hubs, true)!.counts.total, 1);
  // With the step's last film archived too, the map says the film is missing.
  const none = bank(["paow-giv-p4-01", "paow-giv-p4-02"]), ng = gameGraph(none, "paow");
  assert.deepEqual([edgeInfo(ng, DEAL, {}, true)!.tag, bankSummary(ng).missing - bankSummary(game).missing], [{ kind: "gap", gap: "MISSING", word: "saknas" }, 1]);
  assert.deepEqual(graphOf(none).edge[DEAL].takes.filter((t) => t.archived).map((t) => t.id), ["paow-giv-p4-01", "paow-giv-p4-02"]);
  // Jämför offers no choice where one film is left.
  assert.equal(choiceEdges(g).some((c) => c.edge.id === DEAL && c.takes.some((t) => t.archived)), false);
});

// ── The one write, as the page sends it: the studio's real writer (putArchive in lib/api.ts) against a fake fetch ──
type Call = { method: string; url: string; ifMatch: string | null; type: string | null; body: unknown };
function fakeFetch(status = 200) {
  const calls: Call[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    calls.push({ method: init?.method ?? "GET", url: String(input), ifMatch: headers.get("if-match"), type: headers.get("content-type"), body: init?.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify(status === 200 ? { id: "x", review: {}, revision: '"ny"' } : { error: "Posten har ändrats sedan den lästes. Läs om klippbanken och försök igen." }), { status });
  }) as typeof fetch;
  return { calls, restore: () => void (globalThis.fetch = real) };
}

test("the write: one PUT to the archive route with the take's revision and nothing but archived; a changed record is a conflict", async () => {
  const g = graphOf(bank()), take = g.takes["paow-giv-p4-01"];
  const f = fakeFetch();
  try {
    await putArchive(take.id, true, take.revision ?? "");
    await putArchive(take.id, false, '"ny"');
    assert.deepEqual(f.calls, [
      { method: "PUT", url: "/api/clip-bank/archive/paow-giv-p4-01", ifMatch: '"paow-giv-p4-01"', type: "application/json", body: { archived: true } },
      { method: "PUT", url: "/api/clip-bank/archive/paow-giv-p4-01", ifMatch: '"ny"', type: "application/json", body: { archived: false } },
    ]);
    await assert.rejects(putArchive(take.id, true, ""), (e: unknown) => e instanceof ApiError && e.kind === "precondition", "a take without a record cannot be archived");
    assert.equal(f.calls.length, 2, "and nothing was sent for it");
  } finally {
    f.restore();
  }
  const changed = fakeFetch(409);
  try {
    await assert.rejects(putArchive(take.id, true, take.revision ?? ""), (e: unknown) => e instanceof ApiError && e.kind === "conflict");
  } finally {
    changed.restore();
  }
});

test("an archived take is not made Primär before it is taken back, and a new Primär lowers the archived one as any other", async () => {
  const b = bank(["paow-giv-p4-01"]), g = graphOf(b);
  const puts: [string, string][] = [];
  const put = async (id: string, decision: string) => { puts.push([id, decision]); return { id, review: {}, revision: '"ny"' }; };
  await assert.rejects(decide(g.takes["paow-giv-p4-01"], "MAIN", "", g, put), /Tagningen är arkiverad\. Ta tillbaka den i Karta först/);
  assert.deepEqual(puts, [], "nothing is written, so the step's films are left as they were");
  // His other decisions on it are still his to make, and choosing another take Primär leaves one Primär on the step.
  await decide(g.takes["paow-giv-p4-01"], "REJECTED", "nej", g, put);
  const made = await makePrimary(g.takes["paow-giv-p4-02"], g, put);
  assert.deepEqual(puts, [["paow-giv-p4-01", "REJECTED"], ["paow-giv-p4-02", "MAIN"], ["paow-giv-p4-01", "ACCEPTED"]]);
  assert.equal(made.lowered.length, 1);
});
