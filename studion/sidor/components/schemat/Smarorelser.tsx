"use client";

// The small motions (breath, head, hand, body, blinks) that a motion opened from Karta plays with in Dockan: a switch
// each and one for all, on a line beside the choice of doll (SchemaView).
import { LIVSDELAR, valdaLivsdelar, type Livsdel } from "../../../../dockan/editor/livsdelar.ts";
import { Switch } from "../ui";

const namn: Record<Livsdel, string> = {
  andning: "Andning", huvud: "Huvud", hand: "Hand", kropp: "Kropp", blinkning: "Blinkning",
};

export function Smarorelser({ liv, onChange }: { liv: string | null; onChange: (val: Livsdel | "alla") => void }) {
  const valda = valdaLivsdelar(liv);
  return (
    <div role="group" aria-label="Små rörelser" className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="text-sm font-medium text-ink">Små rörelser</span>
      {LIVSDELAR.map((del) => (
        <Switch
          key={del}
          size="sm"
          label={namn[del]}
          checked={valda.includes(del)}
          onChange={() => onChange(del)}
        />
      ))}
      <button
        type="button"
        className="text-xs text-dim underline hover:text-ink"
        onClick={() => onChange("alla")}
      >
        {valda.length ? "Stäng av alla" : "Slå på alla"}
      </button>
    </div>
  );
}
