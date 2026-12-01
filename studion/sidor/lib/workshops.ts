// The workshops beside the studio that have servers of their own (studion/server/casino-routes.ts): dockans editor. The studio
// shows each inside its own frame, with the menu still there, and starts its server the first time its page is opened;
// one that already answers is never started twice.
import { labUrl } from "./lab.ts";

export type WorkshopId = "editorn";
export type WorkshopState = { id: WorkshopId; name: string; address: string; answers: boolean; ours: boolean; error: string | null };

/** How each workshop is named and said in the studio. */
export const WORKSHOP_WORDS: Record<WorkshopId, { title: string; starting: string; running: string }> = {
  editorn: { title: "Dockan", starting: "Startar dockans editor …", running: "Dockans editor" },
};

/** Länken från Karta till Dockan behåller rörelsen, platsen och rundan. En sparad tagning har sitt eget val. */
export function medLivsval(adress: string, liv: string | null): string {
  if (liv === null) return adress;
  const url = new URL(adress, "http://localhost");
  if (url.pathname !== "/dockan/" || url.searchParams.has("tagning")) return adress;
  url.searchParams.set("liv", liv);
  return url.pathname + url.search + url.hash;
}

/** Både studions inbäddade editor och Egen flik öppnar samma val. Dealer och robot styr bara studion. */
export function verkstadensAdress(adress: string, params: URLSearchParams): string {
  const url = new URL(adress);
  params.forEach((value, key) => {
    if (key !== "dealer" && key !== "robot") url.searchParams.append(key, value);
  });
  return url.href;
}

async function answer(response: Response | null, what: string): Promise<WorkshopState> {
  if (!response) throw new Error("Servern svarar inte.");
  const body = (await response.json().catch(() => null)) as (WorkshopState & { error?: string }) | null;
  if (!response.ok || !body) throw new Error(body?.error ?? `${what} kunde inte läsas.`);
  return body;
}

/** Whether the workshop's server answers, without starting it. */
export const workshopState = async (id: WorkshopId) => answer(await fetch(labUrl(`/api/verkstader/${id}`)).catch(() => null), WORKSHOP_WORDS[id].running);

/** Starts the workshop's server if it does not answer, and says how it went (the server waits up to 20 s for it). */
export const startWorkshop = async (id: WorkshopId) => answer(await fetch(labUrl(`/api/verkstader/${id}`), { method: "POST" }).catch(() => null), WORKSHOP_WORDS[id].running);

/** All the workshops at once, for the start page. */
export async function workshopStates(): Promise<WorkshopState[]> {
  const response = await fetch(labUrl("/api/verkstader")).catch(() => null);
  if (!response?.ok) return [];
  const body = (await response.json().catch(() => null)) as { workshops?: WorkshopState[] } | null;
  return body?.workshops ?? [];
}
