import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase/admin";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";

// Admin ("hub_operator") accounts are provisioned out-of-band by the platform
// owner (see scripts/promote-admin.ts) — never self-selectable at signup.
const VALID_ROLES = ["buyer", "seller"] as const;

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return NextResponse.json({ error: "Missing bearer token" }, { status: 401 });
  }

  let decoded;
  try {
    decoded = await verifyIdToken(token);
  } catch {
    return NextResponse.json({ error: "Invalid ID token" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { role, name } = body as { role?: string; name?: string };

  await connectToDatabase();

  let user = await User.findOne({ firebaseUid: decoded.uid });

  if (!user) {
    if (!role || !VALID_ROLES.includes(role as (typeof VALID_ROLES)[number])) {
      return NextResponse.json(
        { error: "role is required for first-time sign-in" },
        { status: 400 }
      );
    }
    user = await User.create({
      firebaseUid: decoded.uid,
      email: decoded.email ?? "",
      name: name || decoded.name || decoded.email?.split("@")[0] || "User",
      role,
    });
  }

  return NextResponse.json({
    user: {
      _id: user._id.toString(),
      firebaseUid: user.firebaseUid,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone ?? "",
      address: user.address ?? "",
      avatarUrl: user.avatarUrl ?? "",
    },
  });
}
