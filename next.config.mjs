/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    "/gerente/cargos/exportar": ["./public/nexus-emblema.png"],
    "/gerente/reportes/descargar": ["./public/nexus-emblema.png"],
  },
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
