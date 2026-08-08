import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Cart } from "@/models/Cart";
import { PurchaseRequest } from "@/models/PurchaseRequest";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";
import { notifyRole, notifyUser } from "@/lib/notifications";
import {
  DeliveryAddressError,
  normalizeDeliveryAddress,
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
  const { deliveryAddress } = body as { deliveryAddress?: DeliveryAddressInput };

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

  const cart = await Cart.findOne({ buyerId: user._id }).populate(
    "items.batteryPackId",
    "packId priceInr"
  );
  if (!cart || cart.items.length === 0) {
    return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  }

  const created: unknown[] = [];
  const failed: { packId: string; reason: string }[] = [];

  // Every item is settled one way or another during checkout — either it
  // becomes an order, or it's dropped with a reason. The cart is always
  // emptied afterwards; nothing is left half-checked-out.
  for (const item of cart.items) {
    const packRef = item.batteryPackId as unknown as { _id: string; packId: string } | null;
    if (!packRef) {
      failed.push({ packId: "unknown", reason: "This listing no longer exists" });
      continue;
    }

    const pack = await reservePackForPurchase(String(packRef._id));
    if (!pack) {
      failed.push({ packId: packRef.packId, reason: "No longer available" });
      continue;
    }

    const request = await PurchaseRequest.create({
      buyerId: user._id,
      batteryPackId: pack._id,
      priceInr: pack.priceInr,
      paymentMethod: "cod",
      deliveryAddress: address,
      status: "pending",
    });
    created.push(request);
  }

  cart.items = [];
  await cart.save();

  if (created.length > 0) {
    await Promise.all([
      notifyRole("hub_operator", {
        type: "order_placed",
        title: "New orders placed",
        message: `${user.name} placed ${created.length} order${created.length > 1 ? "s" : ""} at checkout.`,
        link: "/dashboard/orders",
      }),
      notifyUser(String(user._id), {
        type: "order_placed",
        title: "Order placed",
        message: `${created.length} order${created.length > 1 ? "s" : ""} placed successfully and awaiting confirmation.`,
        link: "/orders",
      }),
    ]);
  }

  return NextResponse.json({ created, failed }, { status: created.length > 0 ? 201 : 409 });
}
