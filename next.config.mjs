import { dirname } from "node:path"
import { fileURLToPath } from "node:url"

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  images: { unoptimized: true },
  // Libere outros hosts da rede local em desenvolvimento, ex.: ALLOWED_DEV_ORIGINS=192.168.0.10
  allowedDevOrigins: ["localhost", "127.0.0.1", ...(process.env.ALLOWED_DEV_ORIGINS ?? "").split(",").filter(Boolean)],
}

export default nextConfig
