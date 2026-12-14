import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

export default defineConfig({
  root: resolve(import.meta.dirname, "demo"),
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: {
      "infinity-ui": resolve(import.meta.dirname, "src/index.ts"),
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, "dist-demo"),
    emptyOutDir: true,
  },
});
