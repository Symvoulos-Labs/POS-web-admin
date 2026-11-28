import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react(), tailwindcss(), tsconfigPaths()],
  server: {
    port: 5174,
    proxy: {
      "/api": {
        target: process.env["CENTRAL_API_URL"] ?? "http://localhost:8080",
        changeOrigin: true,
      },
    },
  },
});
