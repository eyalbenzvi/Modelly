import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * GitHub Pages serves a project site from /<repo>/. In Actions the repository
 * name comes from GITHUB_REPOSITORY, so a rename or a fork keeps working.
 */
const repo = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "Modelly";

export default defineConfig(({ command, isPreview }) => ({
  base: process.env.BASE_PATH ?? (command === "build" || isPreview ? `/${repo}/` : "/"),
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src/vendor/stlify", import.meta.url)) },
  },
  worker: { format: "es" },
  build: { target: "es2022", chunkSizeWarningLimit: 1100 },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
}));
