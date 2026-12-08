import { networkInterfaces } from "node:os";

const localIPv4Addresses = Object.values(networkInterfaces())
  .flat()
  .filter((network) => network?.family === "IPv4")
  .map((network) => network?.address)
  .filter((address) => Boolean(address));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  allowedDevOrigins: [...new Set(["localhost", "127.0.0.1", ...localIPv4Addresses])],
  cacheComponents: true,
};

export default nextConfig;
