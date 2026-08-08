import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BuyBackRequest } from "@/models/BuyBackRequest";
import { requireRole, requireUser, authErrorResponse } from "@/lib/auth/requireRole";
import { calculateQuote, type VehicleType } from "@/lib/buyback";
import { notifyRole, notifyUser } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  let user;
  try {
    user = await requireRole(req, ["seller"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const body = await req.json().catch(() => ({}));
  const { vehicleType, estimatedAgeYears, estimatedCapacityPct, city } = body as {
    vehicleType?: VehicleType;
    estimatedAgeYears?: number;
    estimatedCapacityPct?: number;
    city?: string;
  };

  if (!vehicleType || !["2W", "3W", "4W"].includes(vehicleType)) {
    return NextResponse.json({ error: "Invalid vehicleType" }, { status: 400 });
  }
  if (
    typeof estimatedAgeYears !== "number" ||
    typeof estimatedCapacityPct !== "number" ||
    !city?.trim()
  ) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (
    !Number.isFinite(estimatedAgeYears) ||
    estimatedAgeYears < 0 ||
    estimatedAgeYears > 20
  ) {
    return NextResponse.json({ error: "Battery age must be between 0 and 20 years" }, { status: 400 });
  }
  if (
    !Number.isFinite(estimatedCapacityPct) ||
    estimatedCapacityPct < 0 ||
    estimatedCapacityPct > 100
  ) {
    return NextResponse.json({ error: "Estimated capacity must be between 0 and 100%" }, { status: 400 });
  }

  const { scrapFloorInr, capacityPremiumInr, estimatedTotalInr } = calculateQuote(
    vehicleType,
    estimatedCapacityPct
  );

  await connectToDatabase();
  const request = await BuyBackRequest.create({
    sellerId: user._id,
    vehicleType,
    estimatedAgeYears,
    estimatedCapacityPct,
    city,
    scrapFloorInr,
    capacityPremiumInr,
    estimatedTotalInr,
    status: "pending",
  });

  await Promise.all([
    notifyRole("hub_operator", {
      type: "buyback_submitted",
      title: "New buy-back request",
      message: `${user.name} submitted a ${vehicleType} battery for buy-back in ${city}.`,
      link: "/dashboard",
      relatedId: String(request._id),
    }),
    notifyUser(String(user._id), {
      type: "buyback_submitted",
      title: "Buy-back request submitted",
      message: `Your ${vehicleType} battery buy-back request has been submitted for review.`,
      link: "/sell/requests",
      relatedId: String(request._id),
    }),
  ]);

  return NextResponse.json({ request }, { status: 201 });
}

export async function GET(req: NextRequest) {
  let user;
  try {
    user = await requireUser(req);
  } catch (err) {
    return authErrorResponse(err);
  }

  await connectToDatabase();

  const query = user.role === "hub_operator" ? {} : { sellerId: user._id };
  const requests = await BuyBackRequest.find(query)
    .sort({ createdAt: -1 })
    .populate("batteryPackId", "packId")
    .lean();

  return NextResponse.json({ requests });
}
