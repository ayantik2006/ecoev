import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase/admin";
import { connectToDatabase } from "@/lib/mongodb";
import { User, type UserDoc } from "@/models/User";

type Role = "buyer" | "seller" | "hub_operator";

export class AuthError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function requireUser(req: NextRequest): Promise<UserDoc> {
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    throw new AuthError(401, "Missing Authorization bearer token");
  }

  let decoded;
  try {
    decoded = await verifyIdToken(token);
  } catch {
    throw new AuthError(401, "Invalid or expired ID token");
  }

  await connectToDatabase();
  const user = (await User.findOne({
    firebaseUid: decoded.uid,
  }).lean()) as UserDoc | null;

  if (!user) {
    throw new AuthError(404, "No user profile found for this account");
  }

  return user;
}

export async function requireRole(
  req: NextRequest,
  roles: Role[]
): Promise<UserDoc> {
  const user = await requireUser(req);
  if (!roles.includes(user.role as Role)) {
    throw new AuthError(403, `Requires role: ${roles.join(" or ")}`);
  }
  return user;
}

export function authErrorResponse(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
