import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  bannerFiles,
  deleteBannerImage,
  getBanner,
  getBannerRaw,
  moveBanner,
  removeBanner,
  resolveImages,
  updateBanner,
  validateBannerFields,
} from "@/lib/banners";

export const runtime = "nodejs";

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Edit a banner. JSON body: text fields, `active`, `images` (only the images
// that changed, as file names from /api/admin/banners/upload) and
// `remove_image_lg`.
export async function PUT(request, { params }) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const existing = await getBannerRaw(id);
    if (!existing) return NextResponse.json({ error: "Banner not found" }, { status: 404 });

    const { values, errors } = validateBannerFields(body ?? {});
    const images = await resolveImages(body ?? {}, existing);
    const allErrors = { ...errors, ...images.errors };
    if (Object.keys(allErrors).length) {
      return NextResponse.json({ error: "Please fix the highlighted fields", errors: allErrors }, { status: 400 });
    }

    await updateBanner(id, { ...values, ...images.set });
    // Old files are removed only after the database points at the new ones.
    await Promise.all(images.oldFiles.map(deleteBannerImage));
    revalidatePath("/");
    return NextResponse.json({ success: true, banner: await getBanner(id) });
  } catch (err) {
    console.error("Updating banner failed:", err);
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
