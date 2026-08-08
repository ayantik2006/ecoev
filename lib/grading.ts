export type Grade = "A" | "B" | "C" | "Scrap";

export const GRADE_THRESHOLDS: Record<Grade, string> = {
  A: "≥ 80% capacity retained",
  B: "65–79% capacity retained",
  C: "50–64% capacity retained",
  Scrap: "< 50% capacity retained",
};

export function gradeFromCapacityPct(pct: number): Grade {
  if (pct >= 80) return "A";
  if (pct >= 65) return "B";
  if (pct >= 50) return "C";
  return "Scrap";
}

export const GRADING_STAGES = [
  {
    stage: 1 as const,
    name: "Visual & Mechanical",
    description:
      "Casing, terminals, and busbars inspected for swelling, corrosion, or physical damage before any pack is powered up.",
  },
  {
    stage: 2 as const,
    name: "BMS & Usage History",
    description:
      "Battery management system logs pulled for charge-cycle count, fault history, and depth-of-discharge patterns over the pack's service life.",
  },
  {
    stage: 3 as const,
    name: "Insulation & Leakage",
    description:
      "High-voltage insulation resistance and leakage current tested to confirm the pack is safe to handle and reintegrate.",
  },
  {
    stage: 4 as const,
    name: "Capacity Test C/3",
    description:
      "Full charge/discharge cycle at a C/3 rate measures true remaining capacity against the pack's original rated kWh.",
  },
  {
    stage: 5 as const,
    name: "Impedance Spectroscopy",
    description:
      "Electrochemical impedance spectroscopy detects internal resistance drift and cell imbalance invisible to a simple capacity test.",
  },
  {
    stage: 6 as const,
    name: "Thermal Ramp & Imaging",
    description:
      "Pack is thermally imaged under load to rule out hotspots or uneven cell temperatures before certification is issued.",
  },
];

export const GRADE_COPY: Record<
  Grade,
  { label: string; useCase: string; color: string }
> = {
  A: {
    label: "Grade A",
    useCase: "Solar / telecom backup storage",
    color: "var(--color-mint)",
  },
  B: {
    label: "Grade B",
    useCase: "Home & commercial backup storage",
    color: "var(--color-seafoam)",
  },
  C: {
    label: "Grade C",
    useCase: "Low-cycle stationary storage, streetlights",
    color: "var(--color-amber)",
  },
  Scrap: {
    label: "Scrap",
    useCase: "Material recovery & recycling",
    color: "var(--color-slate)",
  },
};
