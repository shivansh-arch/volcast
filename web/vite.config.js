import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `npm run dev` serves only the page, so it passes /api on to the Python server.
  server: { proxy: { "/api": "http://localhost:8000" } },
});
