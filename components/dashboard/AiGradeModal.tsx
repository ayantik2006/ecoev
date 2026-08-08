"use client";

import { useRef, useState, type FormEvent } from "react";
import { X, Sparkles, AlertTriangle, RotateCcw, Thermometer, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { GRADE_COPY, type Grade } from "@/lib/grading";

interface TelemetryValues {
  voltage_mean?: number;
  voltage_std?: number;
  voltage_min?: number;
  voltage_max?: number;
  current_mean?: number;
  current_std?: number;
  temperature_mean?: number;
  temperature_std?: number;
  cycle_number?: number;
  energy_wh?: number;
  Re?: number;
  Rct?: number;
}

interface AiSuggestion {
  grade: Grade;
  confidence: number;
  probabilities: Record<string, number>;
  recommendedApplication: string;
  disclaimer: string;
}

interface ThermalSuggestion {
  grade: Grade;
  confidence: number;
  probabilities: Record<string, number>;
  isSyntheticModel: boolean;
  disclaimer: string;
}

interface Props {
  requestId: string;
  initialTelemetry?: TelemetryValues;
  getToken: () => Promise<string>;
  onClose: () => void;
  onApply: (grade: Grade) => void;
}

interface FieldSpec {
  key: keyof TelemetryValues;
  label: string;
  unit: string;
  step: string;
}

const FIELD_GROUPS: { title: string; fields: FieldSpec[] }[] = [
  {
    title: "Voltage",
    fields: [
      { key: "voltage_mean", label: "Mean", unit: "V", step: "0.01" },
      { key: "voltage_std", label: "Std dev", unit: "V", step: "0.01" },
      { key: "voltage_min", label: "Min", unit: "V", step: "0.01" },
      { key: "voltage_max", label: "Max", unit: "V", step: "0.01" },
    ],
  },
  {
    title: "Current",
    fields: [
      { key: "current_mean", label: "Mean", unit: "A", step: "0.01" },
      { key: "current_std", label: "Std dev", unit: "A", step: "0.01" },
    ],
  },
  {
    title: "Temperature",
    fields: [
      { key: "temperature_mean", label: "Mean", unit: "°C", step: "0.1" },
      { key: "temperature_std", label: "Std dev", unit: "°C", step: "0.1" },
    ],
  },
  {
    title: "Age & energy",
    fields: [
      { key: "cycle_number", label: "Charge cycles", unit: "cyc", step: "1" },
      { key: "energy_wh", label: "Energy delivered", unit: "Wh", step: "0.1" },
    ],
  },
  {
    title: "Impedance",
    fields: [
      { key: "Re", label: "Electrolyte (Re)", unit: "Ω", step: "0.001" },
      { key: "Rct", label: "Charge transfer (Rct)", unit: "Ω", step: "0.001" },
    ],
  },
];

const TOTAL_FIELDS = FIELD_GROUPS.reduce((n, g) => n + g.fields.length, 0);
const GRADE_ORDER: Grade[] = ["A", "B", "C", "Scrap"];
const API_GRADE_KEY: Record<Grade, string> = { A: "A", B: "B", C: "C", Scrap: "SCRAP" };

function TelemetryField({
  field,
  value,
  onChange,
}: {
  field: FieldSpec;
  value: number | undefined;
  onChange: (raw: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={field.key} className="mb-1 text-[12.5px] font-medium text-slate">
        {field.label}
      </Label>
      <div className="relative">
        <Input
          id={field.key}
          type="number"
          step={field.step}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="—"
          className="pr-9 text-[13px]"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11.5px] text-slate/70">
          {field.unit}
        </span>
      </div>
    </div>
  );
}

function ProbabilityBars({ probabilities }: { probabilities: Record<string, number> }) {
  return (
    <div className="mt-3 space-y-1.5">
      {GRADE_ORDER.map((grade) => {
        const p = probabilities[API_GRADE_KEY[grade]] ?? 0;
        return (
          <div key={grade} className="flex items-center gap-2 text-[11.5px]">
            <span className="w-11 shrink-0 font-semibold text-navy">{GRADE_COPY[grade].label}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.round(p * 100)}%`, backgroundColor: GRADE_COPY[grade].color }}
              />
            </div>
            <span className="w-9 shrink-0 text-right text-slate">{Math.round(p * 100)}%</span>
          </div>
        );
      })}
    </div>
  );
}

export function AiGradeModal({ requestId, initialTelemetry, getToken, onClose, onApply }: Props) {
  const [values, setValues] = useState<TelemetryValues>(initialTelemetry ?? {});
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<AiSuggestion | null>(null);

  const thermalInputRef = useRef<HTMLInputElement>(null);
  const [thermalFile, setThermalFile] = useState<File | null>(null);
  const [thermalPreview, setThermalPreview] = useState<string | null>(null);
  const [thermalRunning, setThermalRunning] = useState(false);
  const [thermalError, setThermalError] = useState<string | null>(null);
  const [thermalSuggestion, setThermalSuggestion] = useState<ThermalSuggestion | null>(null);

  function handleThermalFileChange(file: File | null) {
    setThermalFile(file);
    setThermalSuggestion(null);
    setThermalError(null);
    if (thermalPreview) URL.revokeObjectURL(thermalPreview);
    setThermalPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleAnalyzeThermal() {
    if (!thermalFile) return;
    setThermalRunning(true);
    setThermalError(null);
    try {
      const token = await getToken();
      const body = new FormData();
      body.append("image", thermalFile);
      const res = await fetch(`/api/buyback/${requestId}/ai-grade-thermal`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Thermal analysis failed");
      setThermalSuggestion(data.thermal);
    } catch (err) {
      setThermalSuggestion(null);
      setThermalError(err instanceof Error ? err.message : "Thermal analysis failed");
    } finally {
      setThermalRunning(false);
    }
  }

  function setField(key: keyof TelemetryValues, raw: string) {
    setValues((prev) => {
      const next = { ...prev };
      if (raw.trim() === "") {
        delete next[key];
      } else {
        const n = Number(raw);
        if (!Number.isNaN(n)) next[key] = n;
      }
      return next;
    });
  }

  async function handleAnalyze(e: FormEvent) {
    e.preventDefault();
    setRunning(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`/api/buyback/${requestId}/ai-grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ telemetry: values }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "AI grading failed");
      setSuggestion(data.ai);
    } catch (err) {
      setSuggestion(null);
      setError(err instanceof Error ? err.message : "AI grading failed");
    } finally {
      setRunning(false);
    }
  }

  const filledCount = Object.keys(values).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-line bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-[18px] text-navy">
              <Sparkles size={17} className="text-teal" /> AI grade assistant
            </h2>
            <p className="mt-1 max-w-md text-[12.5px] text-slate">
              Enter whatever readings are available from the capacity test / impedance
              spectroscopy stages. Missing values are imputed — more readings means a more
              reliable suggestion.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate hover:text-navy">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleAnalyze} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            {FIELD_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="eyebrow mb-2 text-slate">{group.title}</p>
                <div className="grid grid-cols-2 gap-3">
                  {group.fields.map((f) => (
                    <TelemetryField
                      key={f.key}
                      field={f}
                      value={values[f.key]}
                      onChange={(raw) => setField(f.key, raw)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full bg-teal transition-all"
                style={{ width: `${(filledCount / TOTAL_FIELDS) * 100}%` }}
              />
            </div>
            <p className="shrink-0 text-[11.5px] text-slate">
              {filledCount} of {TOTAL_FIELDS} readings
            </p>
          </div>

          {error && (
            <p className="rounded-md bg-[#FBEAE7] p-2.5 text-[12.5px] text-[#9A3324]">{error}</p>
          )}

          {suggestion && (
            <div className="rounded-lg border border-line bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="text-[13.5px] font-semibold text-navy">
                  AI suggests{" "}
                  <span style={{ color: GRADE_COPY[suggestion.grade].color }}>
                    {GRADE_COPY[suggestion.grade].label}
                  </span>
                </p>
                <p className="text-[12.5px] font-medium text-slate">
                  {Math.round(suggestion.confidence * 100)}% confidence
                </p>
              </div>
              <p className="mt-1 text-[12.5px] text-slate">
                Recommended use: {suggestion.recommendedApplication}
              </p>

              <ProbabilityBars probabilities={suggestion.probabilities} />

              <div className="mt-3 flex items-start gap-1.5 rounded-md bg-[#FFF7E6] p-2 text-[11.5px] text-[#7A5A00]">
                <AlertTriangle size={13} className="mt-px shrink-0" />
                <span>{suggestion.disclaimer}</span>
              </div>
            </div>
          )}

          <div className="border-t border-line pt-5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-navy">
                <Thermometer size={15} className="text-slate" /> Thermal scan
                <span className="ml-1 rounded-full bg-[#FFF7E6] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#7A5A00]">
                  Prototype model
                </span>
              </p>
            </div>
            <p className="mt-1 text-[12px] text-slate">
              Optional. Trained only on synthetic thermal patterns, not real battery images —
              treat this as an advisory read, not a safety determination. It is never applied to
              the assigned grade automatically.
            </p>

            <div className="mt-3 flex items-center gap-3">
              <input
                ref={thermalInputRef}
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={(e) => handleThermalFileChange(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => thermalInputRef.current?.click()}
                className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-line text-slate transition-colors hover:border-teal hover:text-teal"
              >
                {thermalPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thermalPreview} alt="Thermal scan preview" className="h-full w-full object-cover" />
                ) : (
                  <Upload size={18} />
                )}
              </button>
              <div className="flex-1">
                <p className="truncate text-[12.5px] text-navy">
                  {thermalFile ? thermalFile.name : "No image selected"}
                </p>
                <p className="text-[11.5px] text-slate">PNG or JPG, up to 8MB</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!thermalFile || thermalRunning}
                onClick={handleAnalyzeThermal}
              >
                {thermalRunning ? "Analyzing…" : "Analyze"}
              </Button>
            </div>

            {thermalError && (
              <p className="mt-3 rounded-md bg-[#FBEAE7] p-2.5 text-[12.5px] text-[#9A3324]">
                {thermalError}
              </p>
            )}

            {thermalSuggestion && (
              <div className="mt-3 rounded-lg border border-line bg-surface p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[13.5px] font-semibold text-navy">
                    Thermal read:{" "}
                    <span style={{ color: GRADE_COPY[thermalSuggestion.grade].color }}>
                      {GRADE_COPY[thermalSuggestion.grade].label}
                    </span>
                  </p>
                  <p className="text-[12.5px] font-medium text-slate">
                    {Math.round(thermalSuggestion.confidence * 100)}% confidence
                  </p>
                </div>

                <ProbabilityBars probabilities={thermalSuggestion.probabilities} />

                {(thermalSuggestion.grade === "C" || thermalSuggestion.grade === "Scrap") && (
                  <div className="mt-3 flex items-start gap-1.5 rounded-md bg-[#FBEAE7] p-2 text-[11.5px] text-[#9A3324]">
                    <AlertTriangle size={13} className="mt-px shrink-0" />
                    <span>Elevated thermal read — recommend a manual thermal inspection (stage 6) before finalizing a grade.</span>
                  </div>
                )}

                <div className="mt-3 flex items-start gap-1.5 rounded-md bg-[#FFF7E6] p-2 text-[11.5px] text-[#7A5A00]">
                  <AlertTriangle size={13} className="mt-px shrink-0" />
                  <span>{thermalSuggestion.disclaimer}</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="ghost" size="md" onClick={onClose}>
              Close
            </Button>
            <Button type="submit" variant="outline" size="md" disabled={running}>
              {running ? (
                "Analyzing…"
              ) : suggestion ? (
                <>
                  <RotateCcw size={14} /> Re-analyze
                </>
              ) : (
                <>
                  <Sparkles size={14} /> Run AI analysis
                </>
              )}
            </Button>
            {suggestion && (
              <Button
                type="button"
                size="md"
                onClick={() => {
                  onApply(suggestion.grade);
                  onClose();
                }}
                className={cn("min-w-[9.5rem]")}
              >
                Apply Grade {suggestion.grade}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
