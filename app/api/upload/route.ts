import { NextRequest, NextResponse } from "next/server";
import { requireUser, authErrorResponse } from "@/lib/auth/requireRole";
import { uploadImage } from "@/lib/cloudinary";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const ALLOWED_FOLDERS = ["avatars", "battery-packs"];

export async function POST(req: NextRequest) {
  try {
    await requireUser(req);
  } catch (err) {
    return authErrorResponse(err);
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image must be under 5MB" }, { status: 400 });
  }

  const folderInput = form?.get("folder");
  const folder = ALLOWED_FOLDERS.includes(String(folderInput)) ? String(folderInput) : "misc";

  const buffer = Buffer.from(await file.arrayBuffer());
  const url = await uploadImage(buffer, folder);

  return NextResponse.json({ url });
}
