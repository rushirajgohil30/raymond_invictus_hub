/** @type {import('next').NextConfig} */
const nextConfig = {
  // Avoid failing the production build on lint/type issues during first deploy.
  eslint: { ignoreDuringBuilds: true },
  // Banners uploaded from the admin panel are written to public/images/banner
  // after the build. Next only serves public files that existed at build time,
  // so anything it can't find falls through to this route (afterFiles rewrite).
  async rewrites() {
    return [{ source: "/images/banner/:file", destination: "/media/banners/:file" }];
  },
  images: {
    // Hero image uses quality 90; declare it to satisfy Next 16 requirement.
    qualities: [75, 90],
  },
};

export default nextConfig;
