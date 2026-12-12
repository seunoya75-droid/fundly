import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// If you deploy to GitHub Pages under a repo subpath, uncomment and set base:
// base: "/your-repo-name/",
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react-vendor";
          if (/[\\/](recharts|d3-|victory-vendor|lodash|decimal\.js-light|internmap|delaunator|robust-predicates)[\\/]/.test(id)) return "charts-vendor";
        },
      },
    },
  },
});
