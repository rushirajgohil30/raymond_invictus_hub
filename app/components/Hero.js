import { DEFAULT_BANNER, getActiveBanners } from "@/lib/banners";
import HeroSlider from "./HeroSlider";

// Active banners are managed in Admin > Banners. If none are active (or the
// database is unreachable) the original hero is shown so the page never breaks.
async function loadBanners() {
  try {
    const banners = await getActiveBanners();
    if (banners.length) return banners;
  } catch (err) {
    console.error("Could not load banners:", err);
  }
  return [DEFAULT_BANNER];
}

export default async function Hero() {
  const banners = await loadBanners();

  return (
    <section className="hero" id="top">
      <HeroSlider banners={banners} />
    </section>
  );
}
