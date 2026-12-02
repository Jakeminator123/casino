"use client";

import { kortIOrdning, kortmatris, kortplan, platsmarke, type Kortplats } from "@/lib/kortplan";

type Kortbild = {lage: "lagd" | "tom" | "hel" | "del" | "saknas"; titel?: string; oppna?: () => void; valt?: boolean};
type Platsval = {vald: string; valj: (plats: string) => void; antal: (plats: string) => number};
const namn = (plats: string) => plats === "D" ? "Dealern" : `Plats ${plats}`;
const farg = {
  lagd: {fill: "#f0ede1", stroke: "#aba58c"}, tom: {fill: "none", stroke: "#a9b5a8"},
  hel: {fill: "var(--color-godkand)", stroke: "#214c39"},
  del: {fill: "#306748", stroke: "var(--color-godkand)"},
  saknas: {fill: "var(--color-well)", stroke: "var(--color-line-hi)"},
};

export function Kortplan({ platser, visa, etikett, platsval }: {
  platser: Kortplats[]; visa: (p: Kortplats) => Kortbild | null; etikett: string; platsval?: Platsval;
}) {
  const g = kortplan;
  // The table on the panel's own ground: no dark box around the half circle.
  return <div className="relative w-full overflow-hidden rounded-lg">
    <svg viewBox={`${g.x} ${g.z} ${g.bredd} ${g.djup}`} className="block h-auto w-full" role="group" aria-label={etikett}>
      <path d={g.filt} fill="#22463e" stroke="#705740" strokeWidth={2*g.reling} strokeLinejoin="round" />
      <path d={g.filt} fill="#22463e" />
      {kortIOrdning(platser).map(p => {
        const kort = visa(p);
        if (!kort) return null;
        const {lage, oppna, titel} = kort;
        return <rect key={p.id} data-kortplats={p.id} data-lage={lage} width={g.kortbredd} height={g.kortlangd} rx={g.hornradie}
          transform={`matrix(${kortmatris(p).join(" ")})`} {...farg[lage]}
          stroke={kort.valt ? "var(--color-brass-hi)" : farg[lage].stroke}
          strokeWidth={kort.valt ? 2 : 1} strokeDasharray={lage === "del" ? "3 2" : undefined} vectorEffect="non-scaling-stroke"
          className={oppna ? "cursor-pointer focus-visible:stroke-brass-hi" : undefined}
          role={oppna ? "button" : undefined} aria-label={titel} aria-pressed={kort.valt} tabIndex={oppna ? 0 : undefined}
          onClick={oppna} onKeyDown={oppna ? e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); oppna(); } } : undefined}>
          {titel && <title>{titel}</title>}
        </rect>;
      })}
    </svg>
    {platser.filter(p => p.kort === 1).map(p => {
      const style = platsmarke(p), text = p.plats === "D" ? "Dealern" : p.plats;
      if (!platsval) return <span key={p.id} style={style} aria-hidden="true"
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xs font-medium text-white">{text}</span>;
      const titel = `${namn(p.plats)}, ${platsval.antal(p.plats)} kort`;
      return <button key={p.id} type="button" className="bordsplats" style={style} aria-label={titel}
        title={titel} aria-pressed={p.plats === platsval.vald} onClick={() => platsval.valj(p.plats)}>
        <span>{text}</span>
      </button>;
    })}
  </div>;
}
