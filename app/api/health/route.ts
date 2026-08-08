import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { adminAuth } from "@/lib/firebase/admin";

export async function GET() {
  const status: Record<string, string> = {};

  try {
    await connectToDatabase();
    status.mongodb = "connected";
  } catch (err) {
    status.mongodb = `error: ${err instanceof Error ? err.message : String(err)}`;
  }

  try {
    adminAuth();
    status.firebaseAdmin = "initialized";
  } catch (err) {
    status.firebaseAdmin = `error: ${err instanceof Error ? err.message : String(err)}`;
  }

  const ok = status.mongodb === "connected" && status.firebaseAdmin === "initialized";

  return NextResponse.json(status, { status: ok ? 200 : 500 });
}
