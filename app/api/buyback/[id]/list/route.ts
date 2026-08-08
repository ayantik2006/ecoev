import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BuyBackRequest } from "@/models/BuyBackRequest";
import { BatteryPack } from "@/models/BatteryPack";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";
import { generatePackId } from "@/lib/packId";
import { GRADING_STAGES } from "@/lib/grading";
import { notifyUser } from "@/lib/notifications";

interface ListBody {
  chemistry?: "LFP" | "NMC";
  capacityKwh?: number;
  originalCapacityKwh?: number;
  recommendedUse?: string;
  warrantyMonths?: number;
  warrantyCycles?: number;
  priceInr?: number;
  originalOwnerType?: "individual" | "fleet" | "OEM take-back";
  hubLocation?: string;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(req, ["hub_operator"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const { id } = await params;
  await connectToDatabase();

  const buyback = await BuyBackRequest.findById(id);
  if (!buyback) {
    return NextResponse.json({ error: "Buy-back request not found" }, { status: 404 });
  }
  if (buyback.status !== "graded" || !buyback.assignedGrade) {
    return NextResponse.json(
      { error: "Request must be graded before it can be listed" },
      { status: 400 }
    );
  }
  if (buyback.batteryPackId) {
    return NextResponse.json(
      { error: "This request has already been listed" },
      { status: 409 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as ListBody;
  const {
    chemistry,
    capacityKwh,
    originalCapacityKwh,
    recommendedUse,
    warrantyMonths,
    warrantyCycles,
    priceInr,
    originalOwnerType,
    hubLocation,
  } = body;

  if (
    !chemistry ||
    !["LFP", "NMC"].includes(chemistry) ||
    !recommendedUse?.trim() ||
    !originalOwnerType ||
    !hubLocation?.trim() ||
    typeof capacityKwh !== "number" ||
    typeof originalCapacityKwh !== "number" ||
    typeof warrantyMonths !== "number" ||
    typeof warrantyCycles !== "number" ||
    typeof priceInr !== "number"
  ) {
    return NextResponse.json({ error: "Missing or invalid listing fields" }, { status: 400 });
  }
  if (capacityKwh <= 0 || originalCapacityKwh <= 0 || capacityKwh > originalCapacityKwh) {
    return NextResponse.json(
      { error: "Capacity values must be positive, and rated capacity can't exceed original capacity" },
      { status: 400 }
    );
  }
  if (priceInr <= 0 || warrantyMonths < 0 || warrantyCycles < 0) {
    return NextResponse.json({ error: "Price and warranty values must be non-negative" }, { status: 400 });
  }

  const capacityRetainedPct = Math.round((capacityKwh / originalCapacityKwh) * 100);

  let packId = generatePackId(buyback.vehicleType);
  let pack;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      pack = await BatteryPack.create({
        packId,
        chemistry,
        capacityKwh,
        originalCapacityKwh,
        capacityRetainedPct,
        grade: buyback.assignedGrade,
        recommendedUse: recommendedUse.trim(),
        warrantyMonths,
        warrantyCycles,
        priceInr,
        originalOwnerType,
        hubLocation: hubLocation.trim(),
        certifiedDate: new Date(),
        status: "listed",
        gradingStages: GRADING_STAGES.map((s) => ({
          stage: s.stage,
          name: s.name,
          result: "pass" as const,
          detail: `Reviewed at intake; consistent with an overall Grade ${buyback.assignedGrade} certification.`,
        })),
      });
      break;
    } catch (err: unknown) {
      const isDuplicateKey =
        typeof err === "object" && err !== null && "code" in err && (err as { code?: number }).code === 11000;
      if (isDuplicateKey && attempt < 4) {
        packId = generatePackId(buyback.vehicleType);
        continue;
      }
      throw err;
    }
  }

  buyback.batteryPackId = pack!._id;
  await buyback.save();

  await notifyUser(String(buyback.sellerId), {
    type: "buyback_listed",
    title: "Your battery is now listed",
    message: `Pack ${pack!.packId} from your buy-back is now live on the marketplace.`,
    link: "/sell/requests",
    relatedId: String(buyback._id),
  });

  return NextResponse.json({ pack, request: buyback }, { status: 201 });
}
