import Link from "next/link";
import { BatteryCharging, ImageOff, MapPin } from "lucide-react";
import { GradeSeal } from "./GradeSeal";
import { GRADE_COPY, type Grade } from "@/lib/grading";
import { formatInr } from "@/lib/utils";
import { AddToCartButton } from "@/components/marketplace/AddToCartButton";

export interface CertificateCardProps {
  _id: string;
  packId: string;
  grade: Grade;
  chemistry: string;
  capacityKwh: number;
  capacityRetainedPct: number;
  recommendedUse: string;
  priceInr: number;
  hubLocation: string;
  imageUrl?: string;
}

export function CertificateCard(p: CertificateCardProps) {
  return (
    <Link
      href={`/marketplace/${p.packId}`}
      className="group block overflow-hidden rounded-lg border border-line bg-white transition-shadow hover:shadow-[0_8px_24px_-8px_rgba(1,79,92,0.25)]"
    >
      <div className="relative h-32 w-full overflow-hidden bg-surface">
        {p.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.imageUrl}
            alt={`${p.packId} battery pack`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate">
            <ImageOff size={20} strokeWidth={1.5} />
          </div>
        )}
        <div className="absolute right-2.5 top-2.5">
          <GradeSeal grade={p.grade} size={40} />
        </div>
      </div>
      <div className="p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono-brand text-[12px] tracking-wide text-slate">
            {p.packId}
          </span>
          <span className="eyebrow text-teal">{p.chemistry}</span>
        </div>
        <h3 className="mt-1 font-display text-[16px] leading-tight text-navy">
          {p.capacityKwh} kWh · {GRADE_COPY[p.grade].label}
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-slate">
          <BatteryCharging size={12} className="shrink-0" />
          {p.capacityRetainedPct}% retained · {p.recommendedUse}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-slate">
          <MapPin size={12} className="shrink-0" />
          {p.hubLocation}
        </p>
        <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2.5">
          <span className="font-display text-[16px] text-navy">
            {formatInr(p.priceInr)}
          </span>
          <div className="flex items-center gap-2">
            <AddToCartButton batteryPackId={p._id} />
            <span className="text-[12px] font-semibold text-teal group-hover:underline">
              View certificate →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
