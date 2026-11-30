import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    base: env["VITE_BASE_PATH"] || "/",
    plugins: [react(), tailwindcss(), tsconfigPaths()],
    server: {
      port: Number(env["VITE_PORT"] || 5174),
      proxy: {
        "/api": {
          target: env["CENTRAL_API_URL"] || "http://localhost:8080",
          changeOrigin: true,
        },
        "/uploads": {
          target: env["CENTRAL_API_URL"] || "http://localhost:8080",
          changeOrigin: true,
        },
      },
    },
  };
});
