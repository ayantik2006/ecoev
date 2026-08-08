import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GradeSeal } from "@/components/certificate/GradeSeal";
import { Reveal } from "@/components/motion/Reveal";
import { GRADING_STAGES, GRADE_COPY, GRADE_THRESHOLDS, type Grade } from "@/lib/grading";

const grades: Grade[] = ["A", "B", "C", "Scrap"];

export const metadata = {
  title: "Health Score — EcoEV",
  description: "The 6-stage protocol behind every EcoEV battery certificate.",
};

export default function HealthScorePage() {
  return (
    <div>
      <section className="border-b border-line bg-surface px-6 py-12">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-teal">The Health Score</p>
          <h1 className="mt-2 font-display text-[26px] leading-[1.2] text-navy md:text-[32px]">
            One protocol. Every pack. No shortcuts.
          </h1>
          <p className="mt-3 text-[13.5px] leading-[21px] text-slate">
            Six fixed stages, run at every hub, on every pack — same instruments, same
            thresholds, regardless of where it came from.
          </p>
        </Reveal>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-12">
        <ol className="space-y-3">
          {GRADING_STAGES.map((s, i) => (
            <Reveal key={s.stage} delay={i * 0.04}>
              <li className="flex gap-4 rounded-lg border border-line bg-white p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-teal font-mono-brand text-[14px] font-semibold text-teal">
                  {s.stage}
                </div>
                <div>
                  <h2 className="font-display text-[16px] text-navy">{s.name}</h2>
                  <p className="mt-1 text-[13px] leading-[19px] text-slate">{s.description}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="border-t border-line bg-surface px-6 py-12">
        <Reveal className="mx-auto max-w-4xl">
          <h2 className="font-display text-[20px] leading-[26px] text-navy">
            From inspection to grade
          </h2>
          <p className="mt-2 max-w-xl text-[13px] leading-[20px] text-slate">
            Stage 4 capacity retention drives the grade; insulation, impedance, or thermal
            results can flag or fail a pack regardless of capacity.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {grades.map((g) => (
              <div key={g} className="rounded-lg border border-line bg-white p-4">
                <GradeSeal grade={g} size={44} />
                <p className="mt-3 font-display text-[16px] text-navy">{GRADE_COPY[g].label}</p>
                <p className="mt-0.5 text-[12px] font-semibold text-slate">{GRADE_THRESHOLDS[g]}</p>
                <p className="mt-1 text-[12px] text-slate">{GRADE_COPY[g].useCase}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-14 text-center">
        <h2 className="font-display text-[20px] text-navy">See it applied to a real pack</h2>
        <Link href="/marketplace" className="mt-4 inline-block">
          <Button size="lg">Browse certified packs <ArrowRight size={15} /></Button>
        </Link>
      </section>
    </div>
  );
}
