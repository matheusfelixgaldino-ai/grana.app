import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // O indicador do dev ficava sobre a barra de navegação inferior.
  devIndicators: { position: "top-right" },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
