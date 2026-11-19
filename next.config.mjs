/** @type {import('next').NextConfig} */
const nextConfig = {
  // Avoid failing the production build on lint/type issues during first deploy.
  eslint: { ignoreDuringBuilds: true },
  images: {
    // Hero image uses quality 90; declare it to satisfy Next 16 requirement.
    qualities: [75, 90],
  },
};

export default nextConfig;
