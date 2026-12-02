// Scenen's talk with the lab server: the saved looks of the 3D scene (/api/scene-presets, scenen/spara-utseende.ts).
import { ApiError, asApiError } from "../../lib/api.ts";
import { labUrl } from "../../lib/lab.ts";
import { SHIPPED, lookQuery, type ScenePreset } from "../../../../scenen/utseenden.ts";

export type Preset = ScenePreset & { shipped: boolean; revision: string | null };

const kindOf = (status: number) => (status === 409 ? "conflict" : status === 404 ? "missing" : status === 428 ? "precondition" : status === 403 || status === 413 || status === 415 ? "refused" : status >= 500 ? "server" : "invalid");

async function call<T>(path: string, what: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(labUrl(path), { cache: "no-store", ...init });
  } catch {
    throw new ApiError(`${what}: servern svarar inte.`, 0, "network");
  }
  const text = await response.text().catch(() => "");
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {}
  if (!response.ok) throw new ApiError(String((data as { error?: unknown } | null)?.error ?? "") || `${what} gick inte (${response.status}).`, response.status, kindOf(response.status));
  return data as T;
}

/** The look that ships with the studio, as the list gives it: what Scenen knows until the list is read. */
export const shipped = (): Preset[] => SHIPPED.map((p) => ({ ...p, shipped: true, revision: null }));

/** The dealer at the table and the sequence he plays, as the 3D page's address names them (scenen/nycklar.ts PAGE_WORDS); null for none. */
export type DealerWords = { dealer: string | null; sekvens: string | null };
/**
 * The 3D page's address for the look chosen (?forval=<name>), played from its keys (scenen/utseenden.ts lookQuery), with the
 * dealer and sequence chosen (`dealer`, which the 3D page reads beside the look); the bare page for a look that is not there.
 * null while the list has not been read and the look is not one that ships: his own looks are known only from the server's
 * answer, and until 2026-11-30 the frame showed the base look until then (?forval=casino built basgrund first, then casino).
 */
export function lookPage(forval: string, presets: readonly Preset[], listed: boolean, dealer: DealerWords = { dealer: null, sekvens: null }): string | null {
  const chosen = presets.find((p) => p.name === forval);
  if (!chosen && !listed) return null;
  const look = chosen && Object.keys(chosen.state).length ? lookQuery(chosen.state) : "", words = new URLSearchParams();
  for (const word of ["dealer", "sekvens"] as const) if (dealer[word]) words.set(word, dealer[word]);
  const text = [look, words.toString()].filter(Boolean).join("&");
  return `/scenen/${text ? `?${text}` : ""}`;
}

/** Every saved look. */
export async function listPresets(): Promise<{ presets: Preset[]; problems: string[] }> {
  try {
    const answer = await call<{ presets: Preset[]; problems: string[] }>("api/scene-presets", "Utseendena");
    if (!Array.isArray(answer?.presets) || !answer.presets.length) throw new Error("tomt");
    return { presets: answer.presets, problems: answer.problems ?? [] };
  } catch (error) {
    throw asApiError(error, "Utseendena");
  }
}

/** Saves one of his own; revision: the one last read when the name exists (an overwrite), null for a new name. */
export async function savePreset(name: string, body: { label: string; about: string; state: ScenePreset["state"] }, revision: string | null): Promise<Preset> {
  const answer = await call<{ preset: Preset }>(`api/scene-presets/${encodeURIComponent(name)}`, "Utseendet", {
    method: "PUT",
    headers: { "content-type": "application/json", ...(revision ? { "if-match": revision } : {}) },
    body: JSON.stringify(body),
  });
  return answer.preset;
}
