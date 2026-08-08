import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase/admin";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";

// "hub_operator" (admin) is self-selectable exactly once — the very first
// sign-up claims it. After that it's locked and only reassignable out-of-band
// (see scripts/promote-admin.ts).
const SELF_SERVICE_ROLES = ["buyer", "seller"] as const;
const ALL_ROLES = [...SELF_SERVICE_ROLES, "hub_operator"] as const;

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
    if (!role || !ALL_ROLES.includes(role as (typeof ALL_ROLES)[number])) {
      return NextResponse.json(
        { error: "role is required for first-time sign-in" },
        { status: 400 }
      );
    }

    let grantedRole = role;
    if (role === "hub_operator" && (await User.exists({ role: "hub_operator" }))) {
      // Admin already claimed — silently fall back so a late signup can't hijack it.
      grantedRole = "buyer";
    }

    user = await User.create({
      firebaseUid: decoded.uid,
      email: decoded.email ?? "",
      name: name || decoded.name || decoded.email?.split("@")[0] || "User",
      role: grantedRole,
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
