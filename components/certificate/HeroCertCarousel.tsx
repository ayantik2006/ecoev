"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { GradeSeal } from "@/components/certificate/GradeSeal";
import { GRADE_COPY, type Grade } from "@/lib/grading";

type CertCard = {
  id: string;
  chemistry: string;
  grade: Grade;
  capacityPct: number;
  checks: { name: string; pass: boolean }[];
  warranty: string;
};

const CARDS: CertCard[] = [
  {
    id: "ECO-4W-01502",
    chemistry: "NMC",
    grade: "A",
    capacityPct: 80.9,
    checks: [
      { name: "Visual & Mechanical", pass: true },
      { name: "Capacity Test C/3", pass: true },
      { name: "Thermal Imaging", pass: true },
    ],
    warranty: "24-mo / 1,300-cycle warranty",
  },
  {
    id: "ECO-2W-08841",
    chemistry: "LFP",
    grade: "A",
    capacityPct: 86.2,
    checks: [
      { name: "Insulation & Leakage", pass: true },
      { name: "Impedance Spectroscopy", pass: true },
      { name: "Thermal Imaging", pass: true },
    ],
    warranty: "24-mo / 1,500-cycle warranty",
  },
  {
    id: "ECO-3W-06219",
    chemistry: "NMC",
    grade: "B",
    capacityPct: 71.4,
    checks: [
      { name: "BMS & Usage History", pass: true },
      { name: "Capacity Test C/3", pass: true },
      { name: "Visual & Mechanical", pass: true },
    ],
    warranty: "12-mo / 800-cycle warranty",
  },
  {
    id: "ECO-4W-03357",
    chemistry: "LFP",
    grade: "C",
    capacityPct: 58.7,
    checks: [
      { name: "Capacity Test C/3", pass: true },
      { name: "Insulation & Leakage", pass: true },
      { name: "Thermal Imaging", pass: true },
    ],
    warranty: "6-mo / 400-cycle warranty",
  },
];

export function HeroCertCarousel() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % CARDS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const card = CARDS[index];

  return (
    <div className="relative w-full max-w-sm">
      <AnimatePresence mode="wait">
        <motion.div
          key={card.id}
          initial={{ opacity: 0, filter: "blur(10px)", y: 8 }}
          animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
          exit={{ opacity: 0, filter: "blur(10px)", y: -8 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-full rounded-lg border border-line bg-white p-5 shadow-[0_16px_40px_-20px_rgba(1,79,92,0.3)]"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-brand text-[12px] text-slate">{card.id}</span>
            <span className="eyebrow text-teal">{card.chemistry}</span>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <GradeSeal grade={card.grade} size={56} />
            <div>
              <p className="font-display text-[18px] text-navy">{GRADE_COPY[card.grade].label}</p>
              <p className="text-[12px] text-slate">{card.capacityPct}% capacity retained</p>
            </div>
          </div>
          <div className="mt-4 space-y-1.5 border-t border-line pt-3">
            {card.checks.map((c) => (
              <div key={c.name} className="flex items-center justify-between text-[12px]">
                <span className="text-slate">{c.name}</span>
                <span className="font-semibold text-mint">{c.pass ? "Pass" : "Fail"}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-1.5 rounded-md bg-surface p-2.5 text-[12px] text-navy">
            <ShieldCheck size={14} className="text-teal shrink-0" />
            {card.warranty}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="mt-3 flex justify-center gap-1.5">
        {CARDS.map((c, i) => (
          <span
            key={c.id}
            className="h-1.5 rounded-full transition-all duration-500"
            style={{
              width: i === index ? 16 : 6,
              backgroundColor: i === index ? "var(--color-teal)" : "var(--color-line)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
