/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Fully static site — no server, no API routes. `next build` emits ./out
  // ready for any static host or nginx (`try_files $uri $uri/ =404`).
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
