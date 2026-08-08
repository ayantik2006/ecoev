import Link from "next/link";
import { ArrowRight, ShieldCheck, FileCheck2, Recycle, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GradeSeal } from "@/components/certificate/GradeSeal";
import { Reveal } from "@/components/motion/Reveal";
import { GRADING_STAGES, GRADE_COPY, GRADE_THRESHOLDS, type Grade } from "@/lib/grading";

const grades: Grade[] = ["A", "B", "C", "Scrap"];

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-14 md:grid-cols-[1.1fr_0.9fr] md:py-20">
          <Reveal>
            <p className="eyebrow text-teal">Certified second-life storage</p>
            <h1 className="mt-2 font-display text-[26px] leading-[1.2] text-navy md:text-[32px]">
              Every retired EV battery has a second life. We prove which ones deserve it.
            </h1>
            <p className="mt-3 max-w-md text-[13.5px] leading-[21px] text-slate">
              India retires over a million EV packs this decade. Most get scrapped for parts
              because nobody can prove what&apos;s left in them. We grade, certify, and warranty
              the ones that are worth more.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/marketplace">
                <Button size="lg">
                  Browse certified packs <ArrowRight size={15} />
                </Button>
              </Link>
              <Link href="/sell">
                <Button size="lg" variant="outline">Get a buy-back quote</Button>
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="flex items-center justify-center">
            <div className="w-full max-w-sm rounded-lg border border-line bg-white p-5 shadow-[0_16px_40px_-20px_rgba(1,79,92,0.3)]">
              <div className="flex items-center justify-between">
                <span className="font-mono-brand text-[12px] text-slate">ECO-4W-01502</span>
                <span className="eyebrow text-teal">NMC</span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <GradeSeal grade="A" size={56} />
                <div>
                  <p className="font-display text-[18px] text-navy">Grade A</p>
                  <p className="text-[12px] text-slate">80.9% capacity retained</p>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 border-t border-line pt-3">
                {["Visual & Mechanical", "Capacity Test C/3", "Thermal Imaging"].map((s) => (
                  <div key={s} className="flex items-center justify-between text-[12px]">
                    <span className="text-slate">{s}</span>
                    <span className="font-semibold text-mint">Pass</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-1.5 rounded-md bg-surface p-2.5 text-[12px] text-navy">
                <ShieldCheck size={14} className="text-teal shrink-0" />
                24-mo / 1,300-cycle warranty
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Problem */}
      <Reveal>
        <section className="mx-auto max-w-7xl px-6 py-14">
          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="eyebrow text-teal">The problem</p>
              <h2 className="mt-2 font-display text-[20px] leading-[26px] text-navy md:text-[24px] md:leading-[30px]">
                Retired doesn&apos;t mean dead — but nobody can prove it.
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat value="70–80%" label="capacity often remains after EV-grade failure" />
              <Stat value="₹0" label="premium paid when condition is unknown" />
              <Stat value="10+ yrs" label="storage life in a well-graded pack" />
            </div>
          </div>
        </section>
      </Reveal>

      {/* Solution */}
      <section className="border-y border-line bg-teal-dark text-white">
        <Reveal className="mx-auto max-w-7xl px-6 py-14">
          <p className="eyebrow text-mint">The EcoEV approach</p>
          <h2 className="mt-2 max-w-xl font-display text-[20px] leading-[26px] md:text-[24px] md:leading-[30px]">
            Trust is the product. The battery is what gets delivered.
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            <Pillar icon={<FileCheck2 size={18} />} title="An inspection, not a guess" body="Same 6-stage protocol, every pack." />
            <Pillar icon={<Gauge size={18} />} title="A grade tied to real numbers" body="Grades map to measured capacity, not marketing." />
            <Pillar icon={<Recycle size={18} />} title="A warranty behind the grade" body="Recourse if a pack underperforms." />
          </div>
        </Reveal>
      </section>

      {/* How grading works */}
      <Reveal>
        <section className="mx-auto max-w-7xl px-6 py-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow text-teal">How grading works</p>
              <h2 className="mt-2 font-display text-[20px] leading-[26px] text-navy md:text-[24px] md:leading-[30px]">
                The Health Score protocol
              </h2>
            </div>
            <Link href="/health-score" className="text-[13px] font-semibold text-teal hover:underline">
              Full protocol →
            </Link>
          </div>

          <ol className="mt-6 grid gap-3 md:grid-cols-3">
            {GRADING_STAGES.map((s) => (
              <li key={s.stage} className="rounded-lg border border-line bg-white p-4">
                <span className="font-mono-brand text-[12px] text-teal">Stage {s.stage}</span>
                <h3 className="mt-1.5 font-display text-[16px] text-navy">{s.name}</h3>
              </li>
            ))}
          </ol>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {grades.map((g) => (
              <div key={g} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4">
                <GradeSeal grade={g} size={40} />
                <div>
                  <p className="font-display text-[15px] text-navy">{GRADE_COPY[g].label}</p>
                  <p className="text-[12px] text-slate">{GRADE_THRESHOLDS[g]}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      {/* CTA */}
      <Reveal>
        <section className="mx-auto max-w-7xl px-6 pb-16">
          <div className="flex flex-col items-start justify-between gap-4 rounded-lg bg-surface p-7 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-[20px] leading-[26px] text-navy">
                Ready to see what&apos;s in a pack?
              </h2>
              <p className="mt-1 text-[13px] text-slate">
                Browse certified inventory or get an instant buy-back estimate.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/marketplace"><Button size="lg">Browse marketplace</Button></Link>
              <Link href="/sell"><Button size="lg" variant="outline">Sell a battery</Button></Link>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4">
      <p className="font-display text-[24px] text-teal">{value}</p>
      <p className="mt-1 text-[12.5px] leading-[18px] text-slate">{label}</p>
    </div>
  );
}

function Pillar({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div>
      <div className="text-mint">{icon}</div>
      <h3 className="mt-2 font-display text-[16px]">{title}</h3>
      <p className="mt-1 text-[12.5px] leading-[18px] text-white/70">{body}</p>
    </div>
  );
}
