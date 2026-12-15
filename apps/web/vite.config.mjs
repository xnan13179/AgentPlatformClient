import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
export default defineConfig({
  root: root + "apps/web",
  base: "./",
  publicDir: root + "packages/workbench/public",
  server: {
    host: "127.0.0.1",
    port: 5181,
    strictPort: true,
    fs: { allow: [root] },
  },
  preview: { host: "127.0.0.1", port: 5181, strictPort: true },
  build: { outDir: root + "dist", emptyOutDir: true },
});
