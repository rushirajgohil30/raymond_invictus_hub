import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createBanner, resolveImages, validateBannerFields } from "@/lib/banners";

export const runtime = "nodejs";

// Create a banner. JSON body: text fields, `active`, and `images` (file names
// returned by /api/admin/banners/upload). /api/admin/* is protected by middleware.js.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const { values, errors } = validateBannerFields(body ?? {});
    const images = await resolveImages(body ?? {});
    const allErrors = { ...errors, ...images.errors };
    if (Object.keys(allErrors).length) {
      return NextResponse.json({ error: "Please fix the highlighted fields", errors: allErrors }, { status: 400 });
    }

    const banner = await createBanner(values, images.set);
    revalidatePath("/");
    return NextResponse.json({ success: true, banner });
  } catch (err) {
    console.error("Creating banner failed:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
