import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev, /api/spotify-now is proxied to the local stand-in (npm run spotify).
// In production, firebase.json rewrites the same path to the Cloud Function.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      "/api/spotify-now": {
        target: "http://localhost:5050",
        rewrite: () => "/spotify-now",
      },
    },
  },
});
