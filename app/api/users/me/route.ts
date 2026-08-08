import { NextRequest, NextResponse } from "next/server";
import { requireUser, authErrorResponse } from "@/lib/auth/requireRole";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";

function serialize(user: {
  _id: string;
  firebaseUid: string;
  email: string;
  name: string;
  role: string;
  phone?: string | null;
  address?: string | null;
  avatarUrl?: string | null;
}) {
  return {
    _id: user._id.toString(),
    firebaseUid: user.firebaseUid,
    email: user.email,
    name: user.name,
    role: user.role,
    phone: user.phone ?? "",
    address: user.address ?? "",
    avatarUrl: user.avatarUrl ?? "",
  };
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    return NextResponse.json({ user: serialize(user) });
  } catch (err) {
    return authErrorResponse(err);
  }
}

interface PatchBody {
  name?: string;
  phone?: string;
  address?: string;
  avatarUrl?: string;
}

export async function PATCH(req: NextRequest) {
  try {
    const authedUser = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as PatchBody;

    const update: Record<string, string> = {};

    if (body.name !== undefined) {
      const name = body.name.trim();
      if (!name) {
        return NextResponse.json({ error: "Name can't be empty" }, { status: 400 });
      }
      update.name = name;
    }
    if (body.phone !== undefined) update.phone = body.phone.trim();
    if (body.address !== undefined) update.address = body.address.trim();
    if (body.avatarUrl !== undefined) update.avatarUrl = body.avatarUrl.trim();

    await connectToDatabase();
    const user = await User.findByIdAndUpdate(authedUser._id, update, { new: true }).lean();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: serialize(user as never) });
  } catch (err) {
    return authErrorResponse(err);
  }
}
