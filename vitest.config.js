import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Vitest runs the college unit + UI tests; the retirement engine tests stay on node:test (*.test.mjs).
export default defineConfig({
  plugins: [react()],
  test: {
    include: ["tests/**/*.test.{js,jsx}"],
    environment: "jsdom",
    testTimeout: 30000, // the first lazy planner load is slow when every file runs at once
    setupFiles: ["tests/setup.js"],
  },
});
