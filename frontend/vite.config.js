import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  envDir: "..",
  server: {
    proxy: {
      "/api": process.env.VITE_API_URL || "http://localhost:8080",
      "/healthz": process.env.VITE_API_URL || "http://localhost:8080",
    },
  },
});
