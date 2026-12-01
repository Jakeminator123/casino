import { PROOF_VERDICT_LABEL, type ProofVerdict } from "../../lib/verdict.ts";
import { cn } from "../ui/cn";

const CHIP: Record<ProofVerdict, { sign: string; color: string }> = {
  ok: { sign: "✓", color: "border-godkand/40 bg-godkand/12 text-[#6cc595]" },
  remarks: { sign: "!", color: "border-anmarkning/40 bg-anmarkning/12 text-[#f0b07a]" },
  failed: { sign: "✕", color: "border-underkand/40 bg-underkand/12 text-[#ef8b8b]" },
};

export function ProofChip({ verdict, size = "md", className }: { verdict: ProofVerdict; size?: "sm" | "md"; className?: string }) {
  const { sign, color } = CHIP[verdict];
  const label = PROOF_VERDICT_LABEL[verdict];
  return (
    <span
      title={`Granskarens omdöme: ${label}`}
      className={cn(
        "inline-flex shrink-0 select-none items-center whitespace-nowrap rounded-full border font-medium leading-none",
        size === "sm" ? "h-5 gap-1 px-1.5 text-2xs" : "h-6 gap-1.5 px-2 text-xs",
        color,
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
