// Scenen's talk with the lab server: the saved looks of the 3D scene (/api/scene-presets, tools/scene-preset-store.ts). In the
// online copy nothing is written, and the looks are the one that ships with the studio when the copy has none.
import { ApiError, SNAPSHOT_REFUSAL, asApiError } from "../../lib/api.ts";
import { labUrl } from "../../lib/lab.ts";
import { isSnapshot } from "../../lib/mode.ts";
import { SHIPPED, type ScenePreset } from "../../lib/scene-presets.ts";

export type Preset = ScenePreset & { shipped: boolean; revision: string | null };

const kindOf = (status: number) => (status === 409 ? "conflict" : status === 404 ? "missing" : status === 428 ? "precondition" : status === 403 || status === 413 || status === 415 ? "refused" : status >= 500 ? "server" : "invalid");

async function call<T>(path: string, what: string, init?: RequestInit): Promise<T> {
  if (isSnapshot && init?.method && init.method !== "GET") throw new ApiError(SNAPSHOT_REFUSAL, 403, "refused");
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

/** The look that ships with the studio, as the list gives it. */
export const shipped = (): Preset[] => SHIPPED.map((p) => ({ ...p, shipped: true, revision: null }));

/** Every saved look; in the online copy the shipped one when the copy holds none. */
export async function listPresets(): Promise<{ presets: Preset[]; problems: string[] }> {
  try {
    const answer = await call<{ presets: Preset[]; problems: string[] }>("api/scene-presets", "Utseendena");
    if (!Array.isArray(answer?.presets) || !answer.presets.length) throw new Error("tomt");
    return { presets: answer.presets, problems: answer.problems ?? [] };
  } catch (error) {
    if (isSnapshot) return { presets: shipped(), problems: [] };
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
