import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, "src/index.ts"),
      formats: ["es"],
      fileName: "index",
    },
    rollupOptions: {
      external: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "lucide-react",
        "@radix-ui/react-alert-dialog",
        "@radix-ui/react-dialog",
        "@radix-ui/react-slider",
      ],
    },
    sourcemap: true,
    emptyOutDir: true,
  },
  plugins: [
    react(),
    {
      name: "bundle-infinity-ui-css",
      closeBundle() {
        const distDir = resolve(import.meta.dirname, "dist");
        mkdirSync(distDir, { recursive: true });
        const core = readFileSync(resolve(import.meta.dirname, "src/styles/infinity-ui.css"), "utf8");
        const anim = readFileSync(resolve(import.meta.dirname, "src/styles/animation.css"), "utf8");
        writeFileSync(resolve(distDir, "styles.css"), `${core}\n${anim}`);
      },
    },
  ],
});
