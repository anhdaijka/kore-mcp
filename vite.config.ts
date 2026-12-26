import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      ignored: ["**/_refs/**", "**/supabase/**", "**/infra/**"],
    },
  },
  optimizeDeps: {
    exclude: ["_refs", "supabase", "infra"],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ["three"],
          recharts: ["recharts"],
          motion: ["motion"],
        },
      },
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
