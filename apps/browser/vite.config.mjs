import { topologyBoundary } from "../../packages/workbench/build/module-boundary.mjs";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
export default defineConfig(({ mode }) => ({
  plugins: [topologyBoundary(mode)],
  resolve: {
    alias: {
      "@honeyagent/extensions":
        root +
        "packages/workbench/src/workspace/" +
        (mode === "module-check" ? "noExtensions.ts" : "extensions.ts"),
    },
  },
  root: root + "apps/browser",
  base: "./",
  publicDir: root + "packages/workbench/public",
  define: { __HONEYAGENT_BROWSER__: "true" },
  server: {
    host: "127.0.0.1",
    port: 5182,
    strictPort: true,
    fs: { allow: [root] },
  },
  preview: { host: "127.0.0.1", port: 5182, strictPort: true },
  build: { outDir: root + "dist-web", emptyOutDir: true },
}));
