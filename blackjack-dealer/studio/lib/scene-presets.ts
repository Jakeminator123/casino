// Saved looks of the 3D scene (Jakob: "jag vill att bordet och bakgrunden ska vara i 3d så att t.ex. bordets färg ska kunna
// klickas om till en ny färg"): a named look is the keys that differ from the scene's DEFAULTS (src/scene3d-view.ts), kept in
// data/scene-presets/<name>.json and served by the lab server (tools/scene-preset-store.ts, /api/scene-presets). The view
// Scenen (components/scene-editor/SceneView.tsx) plays a look on the 3D page (/scene3d.html, which reads the keys from its
// address), saves the look shown there under a name and applies a saved one. One look ships with the lab and cannot be
// changed: basgrund. casino is his own saved look and is never taken away here. Pure: no DOM, no network.
import type { SceneState } from "../../src/scene3d-view.ts";
import { RETIRED_KEYS, RETIRED_VALUES, SCENE_KEYS, checkValue, encodeValue, hasControl, keySpec, sameValue, type SceneKey } from "./scene-keys.ts";

export type ScenePreset = { schemaVersion: 1; name: string; label: string; about: string; state: Partial<SceneState>; updatedAt: string };

export const PRESET_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const NAME_LIMIT = 40;
export const LABEL_LIMIT = 40;
export const ABOUT_LIMIT = 400;
/** Bytes of one preset file the server takes. */
export const PRESET_BYTES = 16384;
/** Presets of his own the server keeps at most. */
export const OWN_LIMIT = 100;
export const BASE = "basgrund";
/** His own saved looks that the store never takes away (rule 4 of the root AGENTS.md: what he has chosen stays). */
export const KEPT: readonly string[] = ["casino"];

/** The one that ships with the lab. data/scene-presets/basgrund.json holds the same (tools/scene-preset-store.test.ts compares). */
export const SHIPPED: readonly ScenePreset[] = [
  {
    schemaVersion: 1,
    name: "basgrund",
    label: "Basgrund",
    about: "Las Vegas bakom bordet, med rummets egen oskärpa och skimmer vid rumsbyte. Resten är scenens grund.",
    state: { room: "panorama", blur: 5, roomShift: "shimmer" },
    updatedAt: "2026-11-29T00:00:00.000Z",
  },
];
export const SHIPPED_NAMES: readonly string[] = SHIPPED.map((p) => p.name);
export const isShipped = (name: string) => SHIPPED_NAMES.includes(name);

// ── Checking ──
/**
 * The state of a preset: every key known, every value in its range. A key that has been retired (RETIRED_KEYS) is left out
 * without an error, and a choice that has been retired (RETIRED_VALUES) is read as the one that stands in its place, so that
 * a look saved with one still reads and is written without it the next time it is saved. rooms: the rooms the scene has,
 * when known.
 */
export function validateState(value: unknown, rooms?: readonly string[]): { state: Partial<SceneState>; errors: string[] } {
  const errors: string[] = [];
  const state: Record<string, unknown> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return { state: {}, errors: ["state ska vara ett objekt"] };
  for (const [key, v] of Object.entries(value)) {
    if (RETIRED_KEYS.includes(key)) continue;
    const s = keySpec(key);
    if (!s) {
      errors.push(`okänd nyckel ${key.slice(0, 40)}`);
      continue;
    }
    const now = typeof v === "string" && Object.hasOwn(RETIRED_VALUES, key) && Object.hasOwn(RETIRED_VALUES[key], v) ? RETIRED_VALUES[key][v] : v;
    const wrong = checkValue(s, now, rooms);
    if (wrong) errors.push(`${key} ${wrong}`);
    else state[key] = now;
  }
  return { state: state as Partial<SceneState>, errors };
}

/**
 * A preset as it is to be kept under `name`: what was sent (label, about, state; schemaVersion and name may come along and
 * must agree, updatedAt is the server's) checked and cleaned. Errors in Swedish, for the answer.
 */
export function validatePreset(value: unknown, name: string, rooms?: readonly string[]): { preset: Omit<ScenePreset, "updatedAt"> | null; errors: string[] } {
  const errors: string[] = [];
  if (!PRESET_NAME.test(name) || name.length > NAME_LIMIT) errors.push(`namnet får bara ha a–z, 0–9 och bindestreck, högst ${NAME_LIMIT} tecken`);
  if (!value || typeof value !== "object" || Array.isArray(value)) return { preset: null, errors: [...errors, "förvalet ska vara ett objekt"] };
  const v = value as Record<string, unknown>;
  for (const key of Object.keys(v)) if (!["schemaVersion", "name", "label", "about", "state", "updatedAt"].includes(key)) errors.push(`okänt fält ${key.slice(0, 40)}`);
  if (v.schemaVersion !== undefined && v.schemaVersion !== 1) errors.push("schemaVersion ska vara 1");
  if (v.name !== undefined && v.name !== name) errors.push("namnet i förvalet och i adressen skiljer sig");
  const label = typeof v.label === "string" ? v.label.trim() : "";
  if (!label || label.length > LABEL_LIMIT) errors.push(`label ska vara 1–${LABEL_LIMIT} tecken`);
  const about = v.about === undefined ? "" : typeof v.about === "string" ? v.about.trim() : null;
  if (about === null || about.length > ABOUT_LIMIT) errors.push(`about ska vara text, högst ${ABOUT_LIMIT} tecken`);
  if (hasControl(label)) errors.push("label får inte ha styrtecken");
  const checked = validateState(v.state, rooms);
  errors.push(...checked.errors);
  return errors.length ? { preset: null, errors } : { preset: { schemaVersion: 1, name, label, about: about ?? "", state: checked.state }, errors };
}

/** A name for a file from what he called it: "Kvällsljus i skogen" → "kvallsljus-i-skogen". */
export function slugOf(label: string): string {
  return label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, NAME_LIMIT)
    .replace(/-+$/, "");
}

// ── States ──
/** The whole state a preset gives: the scene's defaults with the preset's keys over them. */
export const effective = (defaults: SceneState, state: Partial<SceneState>): SceneState => ({ ...defaults, ...state });

/**
 * What a save keeps of a look: the keys that differ from the scene's defaults, never format (the page's frame, not the look's).
 * A slider's value is kept as the address writes it (encodeValue, four decimals), so that the look played back through the 3D
 * page's address is the look that was saved, and Scenen finds no difference right after a save.
 */
export function savedState(state: SceneState, defaults: SceneState): Partial<SceneState> {
  const kept: Record<string, unknown> = {};
  for (const s of SCENE_KEYS) {
    const value = s.kind === "slider" ? Number(encodeValue(s, state[s.key])) : state[s.key];
    if (s.key !== "format" && !sameValue(value, defaults[s.key])) kept[s.key] = value;
  }
  return kept as Partial<SceneState>;
}

// ── What a save sends (tools/scene-preset-store.ts, PUT /api/scene-presets/<name>) ──
/** A look as Scenen lists it: its name, label and text, whether it ships with the studio, and the revision last read. */
export type Listed = Pick<ScenePreset, "name" | "label" | "about"> & { shipped: boolean; revision: string | null };
export type SaveRequest = { name: string; body: { label: string; about: string; state: Partial<SceneState> }; revision: string | null };

/** Spara over one of his own looks: its own name, label and text, against the revision read, so the store refuses a stale one. */
export function overRequest(look: Listed, state: SceneState, defaults: SceneState): SaveRequest {
  return { name: look.name, body: { label: look.label, about: look.about, state: savedState(state, defaults) }, revision: look.revision };
}

/**
 * Spara som under a new name: never a revision, so that the store refuses a name that is taken (rule 4 of the root AGENTS.md:
 * what he has saved is not written over without his word). A name that is taken, also in another spelling ("Casino",
 * "CASINO" and "casino!" are all casino), is answered with the look that has it; writing over it is a click of its own
 * (overRequest), and a look that ships with the studio is never written over.
 */
export function asRequest(label: string, presets: readonly Listed[], state: SceneState, defaults: SceneState): { error: string } | { taken: Listed } | SaveRequest {
  const title = label.trim(), name = slugOf(title);
  if (!name) return { error: "Ge utseendet ett namn med bokstäver eller siffror." };
  const taken = presets.find((p) => p.name === name);
  if (taken) return { taken };
  return { name, body: { label: title, about: "", state: savedState(state, defaults) }, revision: null };
}

/** The keys in which two looks differ, in the catalogue's order; format does not count. */
export const lookDifferences = (a: SceneState, b: SceneState): SceneKey[] => SCENE_KEYS.filter((s) => s.key !== "format" && !sameValue(a[s.key], b[s.key])).map((s) => s.key);

/** The preset whose whole look is exactly this one, if any (the preferred one first). */
export function matchPreset(state: SceneState, defaults: SceneState, presets: readonly ScenePreset[], preferred?: string): ScenePreset | null {
  const matches = (p: ScenePreset) => lookDifferences(state, effective(defaults, p.state)).length === 0;
  return presets.find((p) => p.name === preferred && matches(p)) ?? presets.find(matches) ?? null;
}

/** A look as the 3D page's address reads it (src/scene3d-ui.ts: every key of DEFAULTS, switches 1/0): "room=skog&dust=0.8". */
export function lookQuery(state: Partial<SceneState>): string {
  const out = new URLSearchParams();
  for (const s of SCENE_KEYS) if (state[s.key] !== undefined) out.set(s.key, encodeValue(s, state[s.key]));
  return out.toString();
}
