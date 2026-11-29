// <ProofChip verdict="remarks" size="sm|md" />: a reviewer's verdict on a file of a proof (lib/verdict.ts proofVerdict),
// as sign AND colour (never colour alone): Användbar ✓ · Med anmärkningar ! · Underkänd ✕, a reviewer's; Väntar på
// granskaragenten ○, dashed: the reviewer's work, not Jakob's. Underlag carries no chip.
import { PROOF_VERDICT_LABEL, type ProofVerdict } from "../../lib/verdict.ts";
import { cn } from "../ui/cn";

const CHIP: Record<ProofVerdict, { sign: string; solid: string; soft: string }> = {
  ok: { sign: "✓", solid: "border-godkand/40 bg-godkand/12 text-[#6cc595]", soft: "border-godkand/60 text-[#6cc595]" },
  remarks: { sign: "!", solid: "border-anmarkning/40 bg-anmarkning/12 text-[#f0b07a]", soft: "border-anmarkning/60 text-[#f0b07a]" },
  failed: { sign: "✕", solid: "border-underkand/40 bg-underkand/12 text-[#ef8b8b]", soft: "border-underkand/60 text-[#ef8b8b]" },
  unreviewed: { sign: "○", solid: "border-vantar/30 bg-vantar/8 text-vantar", soft: "border-vantar/50 text-vantar" },
};

export function ProofChip({ verdict, size = "md", className }: { verdict: ProofVerdict; size?: "sm" | "md"; className?: string }) {
  const { sign, solid, soft } = CHIP[verdict];
  const label = PROOF_VERDICT_LABEL[verdict];
  const waiting = verdict === "unreviewed";
  return (
    <span
      title={waiting ? "En granskare har inte sett den än. Det är inte ditt jobb; säg gärna vad du tycker." : label}
      className={cn(
        "inline-flex shrink-0 select-none items-center whitespace-nowrap rounded-full border font-medium leading-none",
        size === "sm" ? "h-5 gap-1 px-1.5 text-2xs" : "h-6 gap-1.5 px-2 text-xs",
        waiting ? cn("border-dashed bg-transparent", soft) : solid,
        className,
      )}
    >
      <span aria-hidden className={cn("inline-grid place-items-center leading-none", size === "sm" ? "w-2.5 text-[10.5px]" : "w-3 text-[12.5px]")}>
        {sign}
      </span>
      <span>{label}</span>
    </span>
  );
}
