import { NextResponse } from "next/server";
import { deleteUnreferencedImages, saveBannerImage } from "@/lib/banners";

export const runtime = "nodejs";

// Uploads ONE image (multipart/form-data, field "file") and returns its file name.
// Each image is sent in its own request so that a banner with five images never
// goes over the request size limit of the host (4.5 MB on Vercel).
// /api/admin/* is protected by middleware.js.
export async function POST(request) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  }

  try {
    const saved = await saveBannerImage(form.get("file"));
    if (saved.error) return NextResponse.json({ error: saved.error }, { status: 400 });
    return NextResponse.json({ success: true, filename: saved.filename });
  } catch (err) {
    console.error("Uploading banner image failed:", err);
    return NextResponse.json({ error: "Could not store the image. Please try again." }, { status: 500 });
  }
}

// JSON: { files: ["banner-....jpg"] }. Removes uploaded images that were never
// saved on a banner (used when the form is cancelled).
export async function DELETE(request) {
  try {
    const body = await request.json();
    const files = Array.isArray(body?.files) ? body.files.filter((f) => typeof f === "string") : [];
    await deleteUnreferencedImages(files.slice(0, 10));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
