import { notFound } from "next/navigation";
import { MapPin, ImageOff } from "lucide-react";
import { connectToDatabase } from "@/lib/mongodb";
import { BatteryPack } from "@/models/BatteryPack";
import { CertificateFull } from "@/components/certificate/CertificateFull";
import { PurchaseButton } from "@/components/marketplace/PurchaseButton";
import { formatInr } from "@/lib/utils";

interface BatteryPackData {
  _id: string;
  packId: string;
  chemistry: string;
  capacityKwh: number;
  originalCapacityKwh: number;
  capacityRetainedPct: number;
  grade: "A" | "B" | "C" | "Scrap";
  recommendedUse: string;
  warrantyMonths: number;
  warrantyCycles: number;
  priceInr: number;
  originalOwnerType: string;
  hubLocation: string;
  certifiedDate: Date;
  imageUrl?: string;
  status: string;
  gradingStages: { stage: number; name: string; result: "pass" | "flag" | "fail"; detail: string }[];
}

async function getPack(packId: string): Promise<BatteryPackData | null> {
  await connectToDatabase();
  const pack = await BatteryPack.findOne({ packId }).lean();
  if (!pack) return null;
  return { ...pack, _id: String(pack._id) } as unknown as BatteryPackData;
}

export default async function BatteryDetailPage({
  params,
}: {
  params: Promise<{ packId: string }>;
}) {
  const { packId } = await params;
  const pack = await getPack(packId);

  if (!pack) notFound();

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      {pack.imageUrl ? (
        <div className="overflow-hidden rounded-lg border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pack.imageUrl} alt={`${pack.packId} battery pack`} className="h-64 w-full object-cover" />
        </div>
      ) : (
        <div className="flex h-64 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface text-slate">
          <ImageOff size={22} strokeWidth={1.5} />
          <p className="text-[12px]">No photo uploaded</p>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-[13px] text-slate">
            <MapPin size={14} /> {pack.hubLocation}
          </p>
          <h1 className="mt-1 font-display text-[22px] leading-tight text-navy">
            {pack.capacityKwh} kWh {pack.chemistry} pack
          </h1>
        </div>
        <div className="text-right">
          <p className="font-display text-[22px] text-navy">{formatInr(pack.priceInr)}</p>
          <div className="mt-2">
            <PurchaseButton
              available={pack.status === "listed"}
              batteryPackId={pack._id}
              packLabel={`${pack.capacityKwh} kWh ${pack.chemistry} pack · ${pack.packId}`}
              priceInr={pack.priceInr}
            />
          </div>
        </div>
      </div>

      <div className="mt-10">
        <CertificateFull
          packId={pack.packId}
          grade={pack.grade}
          chemistry={pack.chemistry}
          capacityKwh={pack.capacityKwh}
          originalCapacityKwh={pack.originalCapacityKwh}
          capacityRetainedPct={pack.capacityRetainedPct}
          recommendedUse={pack.recommendedUse}
          warrantyMonths={pack.warrantyMonths}
          warrantyCycles={pack.warrantyCycles}
          priceInr={pack.priceInr}
          originalOwnerType={pack.originalOwnerType}
          hubLocation={pack.hubLocation}
          certifiedDate={pack.certifiedDate}
        />
      </div>
    </div>
  );
}
