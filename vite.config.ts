import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const port = Number(env["VITE_PORT"] || 5174);
  const apiTarget = env["CENTRAL_API_URL"] || "http://localhost:8080";
  const proxy = {
    "/api": {
      target: apiTarget,
      changeOrigin: true,
    },
    "/uploads": {
      target: apiTarget,
      changeOrigin: true,
    },
  };

  return {
    base: env["VITE_BASE_PATH"] || "/",
    plugins: [react(), tailwindcss(), tsconfigPaths()],
    server: {
      port,
      allowedHosts: true,
      proxy,
    },
    preview: {
      port,
      allowedHosts: true,
      proxy,
    },
  };
});
