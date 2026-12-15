import { readBannerImage } from "@/lib/banners";

export const runtime = "nodejs";

// Public: serves uploaded banner images. /images/banner/:file is rewritten here
// (next.config.mjs) whenever the file is not a static file, so images added
// after the build work too. Reads public/images/banner first, then the
// database (used on hosts with a read-only disk such as Vercel).
export async function GET(_request, { params }) {
  const { file } = await params;
  const image = await readBannerImage(file);
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(image.data, {
    headers: {
      "Content-Type": image.type,
      // File names are unique per upload, so they can be cached for good.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
