/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Add only the trusted asset hosts used by your CMS before deploying remote media.
    remotePatterns: [],
  },
};

export default nextConfig;
