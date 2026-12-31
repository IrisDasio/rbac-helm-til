import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
  plugins: [solid()],
  // GitHub Pages serves this project from /<repository-name>/.
  // Local development and preview continue to use /.
  base: process.env.GITHUB_ACTIONS ? "/rbac-helm-til/" : "/",
  build: {
    target: "es2022",
    sourcemap: false,
    emptyOutDir: true
  }
});