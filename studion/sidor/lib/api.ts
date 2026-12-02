// Typed reads from the lab server: the proofs and the paid calls. (A view's own reads and writes are in its file under
// lib/: decisions.ts, proof-notes.ts, scenen/utseenden.ts and the others.) Every error is an ApiError with a short Swedish
// message for the page, its HTTP status (0 when the server did not answer) and a kind to branch on.
import type { PaidCalls } from "../../../filmen/betalda-anrop.ts";
import { labUrl } from "./lab.ts";

// ── Shapes ──────────────────────────────────────────────────────────────────
export type ProofFile = { name: string; path: string; kind: "video" | "image"; bytes: number; fps?: number };
/** A reason of the judge: a sentence, or (the external voice) a sentence with the file and frames it is seen in. */
export type DomarSkal = string | { vad?: string; fil?: string; ruta?: string };
/** The independent judge's verdict (.claude/skills/doma: "Föra in domen"), and the external voice beside it where there is one. */
export type Domare = {
  av?: string; dag?: string; dom?: string; skal?: DomarSkal[]; ratta?: DomarSkal[]; sakerhet?: string;
  extern?: { av?: string; modell?: string; dom?: string; skal?: DomarSkal[]; ratta?: DomarSkal[]; sakerhet?: string } | null;
  oenig?: boolean; obs?: string;
};
export type Proof = {
  id: string;
  /** The part of the work the proof belongs to (lib/proof-areas.ts); null where its proof.json names none. */
  area?: string | null;
  title: string | null;
  description: string | null;
  labels: Record<string, string> | null;
  verdicts: Record<string, string> | null;
  /** The whole folder's room on the disk, as the storage map counts it (studion/server/server.ts folderBytes); absent from an older server. */
  bytes?: number | null;
  /** The independent judge's verdict in his place (proof.json domare, the skill doma): never his; his own replaces it. */
  domare?: Domare | null;
  /** The files the proof names as takes (produced films or pictures that may be used); the rest is underlag. */
  takes: string[] | null;
  updatedAt: number | null;
  chapters: { label: string; frame: number }[] | null;
  chaptersByFile?: Record<string, {label:string; frame:number}[]>;
  fps: number;
  /** Its description (proof.json) is there but does not read: said in his words, since title and verdicts are missing then. */
  problem?: string | null;
  files: ProofFile[];
};
export type ProofList = { schemaVersion: 1; proofs: Proof[] };

// ── Errors ──────────────────────────────────────────────────────────────────
export type ApiErrorKind = "network" | "conflict" | "missing" | "precondition" | "refused" | "invalid" | "server";

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  constructor(message: string, status: number, kind: ApiErrorKind) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.kind = kind;
  }
}

const kindOf = (status: number): ApiErrorKind =>
  status === 0 ? "network" : status === 409 ? "conflict" : status === 404 ? "missing" : status === 428 ? "precondition"
  : status === 403 || status === 413 || status === 415 ? "refused" : status >= 500 ? "server" : "invalid";

const DEFAULT_TEXT: Record<ApiErrorKind, string> = {
  network: "Servern svarar inte. Starta den med npm start.",
  conflict: "Posten har ändrats sedan den lästes.",
  missing: "Finns inte.",
  precondition: "Läs om sidan innan du sparar.",
  refused: "Servern tog inte emot det här.",
  invalid: "Servern förstod inte frågan.",
  server: "Något gick fel i servern.",
};

/** Any thrown value as an ApiError, for code that catches. */
export const asApiError = (error: unknown, what = "Det"): ApiError =>
  error instanceof ApiError ? error : new ApiError(`${what} gick inte: ${(error as Error)?.message ?? String(error)}`, 0, "server");

async function read<T>(path: string, what: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(labUrl(path), { cache: "no-store" });
  } catch {
    throw new ApiError(`${what}: ${DEFAULT_TEXT.network}`, 0, "network");
  }
  const text = await response.text().catch(() => "");
  if (!response.ok) {
    let said = "";
    try {
      said = String(JSON.parse(text)?.error ?? "");
    } catch {}
    const kind = kindOf(response.status);
    throw new ApiError(said || `${what}: ${DEFAULT_TEXT[kind]}`, response.status, kind);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(`${what} gick inte att läsa (inte JSON).`, 200, "server");
  }
}

// ── Reads ───────────────────────────────────────────────────────────────────
/** Every proof under domen/prov/ (GET /api/proofs). */
export const getProofs = (): Promise<ProofList> => read<ProofList>("api/proofs", "Proven");

/** The paid calls in the API key's ledger, the last balance known and the agents' day (GET /api/anrop, filmen/betalda-anrop.ts). */
export const getPaidCalls = (): Promise<PaidCalls> =>
  read<PaidCalls>("api/anrop", "De betalda anropen").catch((error: unknown) => {
    // A server started before the route existed answers 404 for it.
    if (error instanceof ApiError && error.status === 404) throw new ApiError("Servern känner inte de betalda anropen än: den behöver startas om.", 404, "missing");
    throw error;
  });

