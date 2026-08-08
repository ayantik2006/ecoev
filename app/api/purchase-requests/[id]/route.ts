import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BatteryPack } from "@/models/BatteryPack";
import { PurchaseRequest } from "@/models/PurchaseRequest";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";
import { notifyUser, type NotificationType } from "@/lib/notifications";

type Status = "pending" | "confirmed" | "out_for_delivery" | "delivered" | "cancelled";

// Which statuses a request may move to from its current one. Delivered and
// cancelled are terminal — an admin can't "un-deliver" or "un-cancel" an order.
const ALLOWED_TRANSITIONS: Record<Status, Status[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(req, ["hub_operator"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const { status } = body as { status?: Status };

  if (!status || !(status in ALLOWED_TRANSITIONS)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  await connectToDatabase();

  const request = await PurchaseRequest.findById(id);
  if (!request) {
    return NextResponse.json({ error: "Purchase request not found" }, { status: 404 });
  }

  const currentStatus = request.status as Status;
  if (currentStatus === status) {
    return NextResponse.json({ request });
  }
  if (!ALLOWED_TRANSITIONS[currentStatus].includes(status)) {
    return NextResponse.json(
      { error: `Cannot move an order from "${currentStatus}" to "${status}"` },
      { status: 409 }
    );
  }

  // Cancelling an order releases the pack back onto the marketplace.
  if (status === "cancelled") {
    await BatteryPack.updateOne(
      { _id: request.batteryPackId, status: "sold" },
      { $set: { status: "listed" } }
    );
  }

  request.status = status;
  await request.save();

  const STATUS_MESSAGE: Record<Status, { type: NotificationType; title: string; message: string }> = {
    pending: { type: "order_placed", title: "Order placed", message: "Your order has been placed." },
    confirmed: {
      type: "order_confirmed",
      title: "Order confirmed",
      message: "Your order has been confirmed and is being prepared.",
    },
    out_for_delivery: {
      type: "order_out_for_delivery",
      title: "Order out for delivery",
      message: "Your order is on its way.",
    },
    delivered: {
      type: "order_delivered",
      title: "Order delivered",
      message: "Your order has been delivered. Thanks for buying with EcoEV!",
    },
    cancelled: {
      type: "order_cancelled",
      title: "Order cancelled",
      message: "Your order has been cancelled and any hold on the pack has been released.",
    },
  };

  const notif = STATUS_MESSAGE[status];
  await notifyUser(String(request.buyerId), {
    type: notif.type,
    title: notif.title,
    message: notif.message,
    link: "/orders",
    relatedId: String(request._id),
  });

  return NextResponse.json({ request });
}
