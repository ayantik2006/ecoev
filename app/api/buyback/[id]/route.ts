import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BuyBackRequest } from "@/models/BuyBackRequest";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";
import { notifyUser, type NotificationType } from "@/lib/notifications";

const STATUS_MESSAGE: Record<string, { type: NotificationType; title: string; message: string }> = {
  quoted: {
    type: "buyback_quoted",
    title: "Buy-back quote ready",
    message: "Your battery buy-back request has been quoted.",
  },
  pickup_scheduled: {
    type: "buyback_pickup_scheduled",
    title: "Pickup scheduled",
    message: "Pickup has been scheduled for your battery buy-back.",
  },
  graded: {
    type: "buyback_graded",
    title: "Battery graded",
    message: "Your battery has been graded by our hub team.",
  },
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
  const { status, assignedGrade } = body as { status?: string; assignedGrade?: string };

  await connectToDatabase();
  const update: Record<string, unknown> = {};
  if (status) update.status = status;
  if (assignedGrade) update.assignedGrade = assignedGrade;

  const request = await BuyBackRequest.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
  if (!request) {
    return NextResponse.json({ error: "Buy-back request not found" }, { status: 404 });
  }

  if (status && STATUS_MESSAGE[status]) {
    const notif = STATUS_MESSAGE[status];
    await notifyUser(String(request.sellerId), {
      type: notif.type,
      title: notif.title,
      message:
        status === "graded" && assignedGrade
          ? `${notif.message} Assigned grade: ${assignedGrade}.`
          : notif.message,
      link: "/sell/requests",
      relatedId: String(request._id),
    });
  }

  return NextResponse.json({ request });
}
