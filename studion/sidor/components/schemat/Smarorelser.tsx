"use client";

import { LIVSDELAR, valdaLivsdelar, type Livsdel } from "../../../../dockan/editor/livsdelar.ts";
import { Switch } from "../ui";

const namn: Record<Livsdel, string> = {
  andning: "Andning", huvud: "Huvud", hand: "Hand", kropp: "Kropp", blinkning: "Blinkning",
};

export function Smarorelser({ liv, onChange }: { liv: string | null; onChange: (val: Livsdel | "alla") => void }) {
  const valda = valdaLivsdelar(liv);
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink">Små rörelser</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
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
    </fieldset>
  );
}
