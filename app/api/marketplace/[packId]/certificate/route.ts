import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BatteryPack } from "@/models/BatteryPack";
import { generateCertificatePdf } from "@/lib/certificate/pdf";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ packId: string }> }
) {
  const { packId } = await params;
  await connectToDatabase();

  const pack = await BatteryPack.findOne({ packId }).lean();
  if (!pack) {
    return NextResponse.json({ error: "Battery pack not found" }, { status: 404 });
  }

  const verifyUrl = new URL(`/marketplace/${pack.packId}`, req.nextUrl.origin).toString();

  const pdfBuffer = await generateCertificatePdf({
    packId: pack.packId,
    grade: pack.grade,
    chemistry: pack.chemistry,
    capacityKwh: pack.capacityKwh,
    originalCapacityKwh: pack.originalCapacityKwh,
    capacityRetainedPct: pack.capacityRetainedPct,
    recommendedUse: pack.recommendedUse,
    warrantyMonths: pack.warrantyMonths,
    warrantyCycles: pack.warrantyCycles,
    priceInr: pack.priceInr,
    originalOwnerType: pack.originalOwnerType,
    hubLocation: pack.hubLocation,
    certifiedDate: pack.certifiedDate,
    verifyUrl,
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pack.packId}-certificate.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
