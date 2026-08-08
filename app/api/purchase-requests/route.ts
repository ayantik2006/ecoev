import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { PurchaseRequest } from "@/models/PurchaseRequest";
import { requireRole, requireUser, authErrorResponse } from "@/lib/auth/requireRole";
import { notifyRole, notifyUser } from "@/lib/notifications";
import {
  DeliveryAddressError,
  normalizeDeliveryAddress,
  releasePack,
  reservePackForPurchase,
  type DeliveryAddressInput,
} from "@/lib/purchaseRequests";

export async function POST(req: NextRequest) {
  let user;
  try {
    user = await requireRole(req, ["buyer"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const body = await req.json().catch(() => ({}));
  const { batteryPackId, deliveryAddress } = body as {
    batteryPackId?: string;
    deliveryAddress?: DeliveryAddressInput;
  };

  if (!batteryPackId?.trim()) {
    return NextResponse.json({ error: "Missing batteryPackId" }, { status: 400 });
  }

  let address;
  try {
    address = normalizeDeliveryAddress(deliveryAddress);
  } catch (err) {
    if (err instanceof DeliveryAddressError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  await connectToDatabase();

  const pack = await reservePackForPurchase(batteryPackId);
  if (!pack) {
    return NextResponse.json(
      { error: "This pack is no longer available for purchase" },
      { status: 409 }
    );
  }

  try {
    const request = await PurchaseRequest.create({
      buyerId: user._id,
      batteryPackId: pack._id,
      priceInr: pack.priceInr,
      paymentMethod: "cod",
      deliveryAddress: address,
      status: "pending",
    });

    await Promise.all([
      notifyRole("hub_operator", {
        type: "order_placed",
        title: "New order placed",
        message: `${user.name} ordered pack ${pack.packId} for ₹${pack.priceInr.toLocaleString("en-IN")}.`,
        link: "/dashboard/orders",
        relatedId: String(request._id),
      }),
      notifyUser(String(user._id), {
        type: "order_placed",
        title: "Order placed",
        message: `Your order for pack ${pack.packId} has been placed and is awaiting confirmation.`,
        link: "/orders",
        relatedId: String(request._id),
      }),
    ]);

    return NextResponse.json({ request }, { status: 201 });
  } catch (err) {
    await releasePack(String(pack._id));
    throw err;
  }
}

export async function GET(req: NextRequest) {
  let user;
  try {
    user = await requireUser(req);
  } catch (err) {
    return authErrorResponse(err);
  }

  await connectToDatabase();

  const query = user.role === "hub_operator" ? {} : { buyerId: user._id };
  const requests = await PurchaseRequest.find(query)
    .sort({ createdAt: -1 })
    .populate("batteryPackId", "packId hubLocation priceInr status")
    .populate("buyerId", "name email phone")
    .lean();

  return NextResponse.json({ requests });
}
