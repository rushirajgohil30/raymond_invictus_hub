import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createBanner, deleteBannerImage, processImageUploads, validateBannerFields } from "@/lib/banners";

export const runtime = "nodejs";

// Create a banner (multipart/form-data). /api/admin/* is protected by middleware.js.
export async function POST(request) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const { values, errors } = validateBannerFields(Object.fromEntries(form));
  const uploads = await processImageUploads(form);
  const allErrors = { ...errors, ...uploads.errors };
  if (Object.keys(allErrors).length) {
    await Promise.all(uploads.newFiles.map(deleteBannerImage));
    return NextResponse.json({ error: "Please fix the highlighted fields", errors: allErrors }, { status: 400 });
  }

  try {
    const banner = await createBanner(values, uploads.set);
    revalidatePath("/");
    return NextResponse.json({ success: true, banner });
  } catch (err) {
    console.error("Creating banner failed:", err);
    await Promise.all(uploads.newFiles.map(deleteBannerImage));
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
