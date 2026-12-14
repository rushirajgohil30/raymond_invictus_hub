import { ensureDefaultBanner, getAllBanners } from "@/lib/banners";
import BannersManager from "./BannersManager";

export const dynamic = "force-dynamic";

export default async function BannersPage() {
  try {
    await ensureDefaultBanner();
  } catch (err) {
    console.error("Could not add the default banner:", err);
  }
  const banners = await getAllBanners();

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Homepage</p>
          <h1>Banners</h1>
        </div>
      </div>
      <BannersManager initialBanners={banners} />
    </>
  );
}
