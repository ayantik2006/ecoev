import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET() {
  await connectToDatabase();
  const exists = await User.exists({ role: "hub_operator" });
  return NextResponse.json({ exists: Boolean(exists) });
}
