import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  esbuild: {
    loader: "jsx",
    include: /(?:src|tests\/pruebas-unitarias)\/.*\.jsx?$/,
    exclude: [],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
        clearMocks: true,
    testTimeout: 20000,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.js"],
    include: [
      "tests/pruebas-unitarias/**/*.test.{js,jsx}",
      "pruebas/**/*.test.js",
    ],
  },
});
