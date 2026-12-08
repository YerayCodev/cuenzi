import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Renderizado dinámico tradicional: las páginas leen la sesión del usuario
  // en cada petición, sin necesidad de Cache Components.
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
