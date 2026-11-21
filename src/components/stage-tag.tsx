import { STAGE_SHORT, type Stage } from "@/lib/labels";

// Each stage has its own colour (blue for entering the uterine cavity,
// orange for the operative procedure) so the two are easy to tell apart.
// The classes are spelled out in full so Tailwind generates them.
export const STAGE_CLASS: Record<Stage, { text: string; soft: string; border: string }> = {
  entry: { text: "text-entry", soft: "bg-entry-soft", border: "border-entry" },
  operative: { text: "text-operative", soft: "bg-operative-soft", border: "border-operative" },
};

export function StageTag({ stage, label }: { stage: Stage; label?: string }) {
  const c = STAGE_CLASS[stage];
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.soft} ${c.text}`}>
      {label ?? STAGE_SHORT[stage]}
    </span>
  );
}
