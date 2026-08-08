import { ShieldCheck, Download } from "lucide-react";
import { GradeSeal } from "./GradeSeal";
import { GRADE_COPY, type Grade } from "@/lib/grading";
import { formatInr } from "@/lib/utils";

export interface GradingStageResult {
  stage: number;
  name: string;
  result: "pass" | "flag" | "fail";
  detail: string;
}

export interface CertificateFullProps {
  packId: string;
  grade: Grade;
  chemistry: string;
  capacityKwh: number;
  originalCapacityKwh: number;
  capacityRetainedPct: number;
  recommendedUse: string;
  warrantyMonths: number;
  warrantyCycles: number;
  priceInr: number;
  originalOwnerType: string;
  hubLocation: string;
  certifiedDate: string | Date;
}

export function CertificateFull(p: CertificateFullProps) {
  const date = new Date(p.certifiedDate);
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-5 border-b border-line bg-teal-dark px-5 py-5 text-white sm:px-7 sm:py-6">
        <div>
          <p className="eyebrow text-mint">Health Score Certificate</p>
          <p className="mt-1.5 font-mono-brand text-[13px] tracking-wide text-white/80">
            {p.packId}
          </p>
          <p className="mt-1 text-[12px] text-white/60">
            Certified {date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · {p.hubLocation}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <GradeSeal grade={p.grade} size={64} />
          <div>
            <p className="font-display text-[18px] leading-tight">{GRADE_COPY[p.grade].label}</p>
            <p className="text-[12px] text-white/70">{p.recommendedUse}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-5 sm:p-7">
        <div>
          <h3 className="font-display text-[16px] text-navy">Specifications</h3>
          <dl className="mt-3 grid grid-cols-2 gap-y-3 text-[13px]">
            <Spec label="Chemistry" value={p.chemistry} />
            <Spec label="Original owner" value={p.originalOwnerType} />
            <Spec label="Rated capacity" value={`${p.capacityKwh} kWh`} />
            <Spec label="Original capacity" value={`${p.originalCapacityKwh} kWh`} />
            <Spec label="Capacity retained" value={`${p.capacityRetainedPct}%`} />
            <Spec label="Price" value={formatInr(p.priceInr)} />
          </dl>

          <div className="mt-6 flex items-start gap-2.5 rounded-lg bg-surface p-3.5">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-teal" />
            <div>
              <p className="text-[13px] font-semibold text-navy">
                {p.warrantyMonths}-month / {p.warrantyCycles}-cycle warranty
              </p>
              <p className="mt-1 text-[12px] leading-[17px] text-slate">
                Covers capacity fade below the certified threshold and BMS faults. Excludes
                post-resale physical damage.
              </p>
            </div>
          </div>

          <a
            href={`/api/marketplace/${p.packId}/certificate`}
            download={`${p.packId}-certificate.pdf`}
            className="mt-5 flex w-fit items-center gap-1.5 rounded-md border border-line px-3 py-2 text-[12.5px] font-semibold text-navy transition-colors hover:border-teal hover:text-teal"
          >
            <Download size={14} /> Download watermarked certificate PDF
          </a>
        </div>
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="eyebrow text-slate">{label}</dt>
      <dd className="mt-1 text-navy">{value}</dd>
    </div>
  );
}
