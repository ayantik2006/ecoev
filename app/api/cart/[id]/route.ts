import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Cart } from "@/models/Cart";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let user;
  try {
    user = await requireRole(req, ["buyer"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const { id } = await params;

  await connectToDatabase();

  const cart = await Cart.findOneAndUpdate(
    { buyerId: user._id },
    { $pull: { items: { batteryPackId: id } } },
    { new: true }
  ).populate("items.batteryPackId", "packId chemistry capacityKwh grade priceInr hubLocation imageUrl status");

  return NextResponse.json({ items: cart?.items ?? [] });
}
