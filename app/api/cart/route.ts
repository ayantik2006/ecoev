import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BatteryPack } from "@/models/BatteryPack";
import { Cart } from "@/models/Cart";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";

const ITEM_POPULATE_FIELDS = "packId chemistry capacityKwh grade priceInr hubLocation imageUrl status";

export async function GET(req: NextRequest) {
  let user;
  try {
    user = await requireRole(req, ["buyer"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  await connectToDatabase();

  const cart = await Cart.findOne({ buyerId: user._id })
    .populate("items.batteryPackId", ITEM_POPULATE_FIELDS)
    .lean();

  return NextResponse.json({ items: cart?.items ?? [] });
}

export async function POST(req: NextRequest) {
  let user;
  try {
    user = await requireRole(req, ["buyer"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const body = await req.json().catch(() => ({}));
  const { batteryPackId } = body as { batteryPackId?: string };
  if (!batteryPackId?.trim()) {
    return NextResponse.json({ error: "Missing batteryPackId" }, { status: 400 });
  }

  await connectToDatabase();

  const pack = await BatteryPack.findOne({ _id: batteryPackId, status: "listed" }).lean();
  if (!pack) {
    return NextResponse.json({ error: "This pack is not available for purchase" }, { status: 409 });
  }

  const cart = await Cart.findOneAndUpdate(
    { buyerId: user._id },
    { $setOnInsert: { buyerId: user._id } },
    { upsert: true, new: true }
  );

  const alreadyInCart = cart.items.some(
    (item: { batteryPackId: unknown }) => String(item.batteryPackId) === batteryPackId
  );
  if (!alreadyInCart) {
    cart.items.push({ batteryPackId, addedAt: new Date() });
    await cart.save();
  }

  await cart.populate("items.batteryPackId", ITEM_POPULATE_FIELDS);

  return NextResponse.json({ items: cart.items }, { status: 201 });
}
