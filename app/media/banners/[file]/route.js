import fs from "node:fs/promises";
import path from "node:path";
import { BANNER_DIR } from "@/lib/banners";

export const runtime = "nodejs";

const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Public: serves uploaded banner images from local disk.
export async function GET(_request, { params }) {
  const { file } = await params;
  const match = /^(banner-[\w-]+)\.(jpg|png|webp)$/.exec(file || "");
  if (!match) return new Response("Not found", { status: 404 });

  try {
    const data = await fs.readFile(path.join(BANNER_DIR, file));
    return new Response(data, {
      headers: {
        "Content-Type": TYPES[match[2]],
        // File names are unique per upload, so they can be cached for good.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
