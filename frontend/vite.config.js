import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api/catalog": {
        target: "http://localhost:8001",
        rewrite: (path) => path.replace(/^\/api\/catalog/, ""),
      },
      "/api/inventory": {
        target: "http://localhost:8002",
        rewrite: (path) => path.replace(/^\/api\/inventory/, ""),
      },
      "/api/orders": {
        target: "http://localhost:8003",
        rewrite: (path) => path.replace(/^\/api\/orders/, ""),
      },
    },
  },
});
