// Spelet (/spelet/): the reads and the moves of the blackjack table the server holds (studion/server/spel-routes.ts), and the
// small rules the view needs to draw it: which cards have landed while the plan's clips play, and a hand's sum.
import type { Spelkort, Spellage, Spelplan, Spelsvar } from "../../server/spel-routes.ts";
import { ApiError } from "./api.ts";
import { labUrl } from "./lab.ts";

export type { Speldel, Spelhand, Spelkort, Spellage, Spelplan, Spelrop, Spelsvar } from "../../server/spel-routes.ts";

/** A move: a new table, the deal with its bets, a player's choice, the answer on insurance, or the round collected. */
export type Drag =
  | { op: "nytt"; dealer?: string; kamera?: string }
  | { op: "start"; insatser: { plats: number; insats: number }[] }
  | { op: "val"; val: "hit" | "stand" | "double" }
  | { op: "forsakring"; ta: boolean }
  | { op: "samla" };

async function svarAv(response: Response): Promise<Spelsvar> {
  const json = (await response.json().catch(() => null)) as (Partial<Spelsvar> & { error?: string }) | null;
  // (a move the game refuses comes back 422 with the table as it stands and the refusal in words: that is an answer)
  if (json?.lage) return json as Spelsvar;
  throw new ApiError(json?.error ?? "Spelet svarade inte.", response.status, response.status === 403 ? "refused" : "server");
}
const fraga = async (init?: RequestInit) => {
  let response: Response;
  try {
    response = await fetch(labUrl("api/spel"), { cache: "no-store", ...init });
  } catch {
    throw new ApiError("Servern svarar inte. Starta den med npm start.", 0, "network");
  }
  return svarAv(response);
};
/** The table as it stands (GET /api/spel). */
export const lasSpel = () => fraga();
/** A move (POST /api/spel). */
export const dra = (drag: Drag) => fraga({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(drag) });

/** The sum of the cards that show their face: an ace is 11 while that does not go over 21. */
export function summaAv(kort: readonly Spelkort[]): number {
  let sum = 0, ess = 0;
  for (const k of kort) {
    if (!k.r) continue;
    if (k.r === "A") { ess++; sum += 11; } else sum += ["K", "Q", "J"].includes(k.r) ? 10 : Number(k.r);
  }
  while (sum > 21 && ess--) sum -= 10;
  return sum;
}

/** Every card on the table by its draw number, the hole card too. */
export const allaDrag = (lage: Spellage): number[] => [...lage.hander.flatMap((h) => h.kort.map((k) => k.drag)), ...lage.dealern.map((k) => k.drag), ...(lage.doltDrag !== null ? [lage.doltDrag] : [])];

/** The draws a plan lays or turns once its steps up to (not including) index `till` have played: a card lands when its call's step is done. */
export function dragTill(plan: Spelplan, till: number): { lagda: number[]; vanda: number[] } {
  const lagda: number[] = [], vanda: number[] = [];
  plan.steg.slice(0, till).forEach((s) => {
    const rop = s.rop === null ? null : plan.rop[s.rop];
    if (rop?.drag == null) return;
    (rop.stadium === "DEALERNS TUR" ? vanda : lagda).push(rop.drag);
  });
  return { lagda, vanda };
}
/** Whether a plan is the collection: its cards stay on the table until its clips have played. */
export const arInsamling = (plan: Spelplan | null) => !!plan?.rop.some((r) => r.stadium === "INSATSER");
