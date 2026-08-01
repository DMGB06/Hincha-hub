import type { NextConfig } from "next";
import { securityHeaderList } from "./src/server/security-headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Oculta el botón "N" / badge de issues de Next en desarrollo (solo visual;
  // el overlay de errores de compilación sigue funcionando).
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaderList(),
      },
    ];
  },
};

export default nextConfig;
