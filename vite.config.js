import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// If you deploy to GitHub Pages under a repo subpath, uncomment and set base:
// base: "/your-repo-name/",
export default defineConfig({
  plugins: [react()],
});
