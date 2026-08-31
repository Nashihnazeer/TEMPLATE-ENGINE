/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Uploaded page media is served from the project's Supabase Storage host.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
