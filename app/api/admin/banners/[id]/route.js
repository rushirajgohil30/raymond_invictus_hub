import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  bannerFiles,
  deleteBannerImage,
  getBanner,
  getBannerRaw,
  moveBanner,
  processImageUploads,
  removeBanner,
  updateBanner,
  validateBannerFields,
} from "@/lib/banners";

export const runtime = "nodejs";

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Edit a banner (multipart/form-data; image optional).
export async function PUT(request, { params }) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let form;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const existing = await getBannerRaw(id);
  if (!existing) return NextResponse.json({ error: "Banner not found" }, { status: 404 });

  const { values, errors } = validateBannerFields(Object.fromEntries(form));
  const uploads = await processImageUploads(form, existing);
  const allErrors = { ...errors, ...uploads.errors };
  if (Object.keys(allErrors).length) {
    await Promise.all(uploads.newFiles.map(deleteBannerImage));
    return NextResponse.json({ error: "Please fix the highlighted fields", errors: allErrors }, { status: 400 });
  }

  try {
    await updateBanner(id, { ...values, ...uploads.set });
    // Old files are removed only after the database points at the new ones.
    await Promise.all(uploads.oldFiles.map(deleteBannerImage));
    revalidatePath("/");
    return NextResponse.json({ success: true, banner: await getBanner(id) });
  } catch (err) {
    console.error("Updating banner failed:", err);
    await Promise.all(uploads.newFiles.map(deleteBannerImage));
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// JSON: { active: boolean } toggles status, { move: "up" | "down" } reorders.
export async function PATCH(request, { params }) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    if (typeof body.active === "boolean") {
      const prev = await updateBanner(id, { active: body.active });
      if (!prev) return NextResponse.json({ error: "Banner not found" }, { status: 404 });
    } else if (body.move === "up" || body.move === "down") {
      await moveBanner(id, body.move);
    } else {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }
    revalidatePath("/");
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Patching banner failed:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  try {
    const removed = await removeBanner(id);
    if (!removed) return NextResponse.json({ error: "Banner not found" }, { status: 404 });
    await Promise.all(bannerFiles(removed).map(deleteBannerImage));
    revalidatePath("/");
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Deleting banner failed:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
