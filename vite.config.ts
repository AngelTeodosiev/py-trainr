import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";
import { PYODIDE_CACHE_NAME, PYODIDE_INDEX_URL } from "./src/worker/pyodideVersion";

const BASE = "/py-trainr/";
const NAVY = "#001B3D";

export default defineConfig({
  // The app is served from https://<user>.github.io/py-trainr/
  base: BASE,
  plugins: [
    react(),
    // See docs/adr/0004-pwa-and-offline.md for what is cached and how updates work.
    VitePWA({
      // A new version waits until the learner presses "Reload" in the update banner.
      registerType: "prompt",
      injectRegister: false,
      manifest: {
        name: "Py-TrainR",
        short_name: "Py-TrainR",
        description: "Learn Python from zero to just past OOP with short lessons and exercises.",
        lang: "en",
        start_url: BASE,
        scope: BASE,
        display: "standalone",
        theme_color: NAVY,
        background_color: NAVY,
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          {
            src: "icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // The app shell, every lesson chunk (course content is bundled), fonts and icons.
        globPatterns: ["**/*.{js,css,html,woff2,png,ico,webmanifest}"],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // The pinned Pyodide release never changes, so it is served from the cache first.
            // src/features/pwa/pyodideCache.ts fills this cache after the first visit.
            // A RegExp, not a function: Workbox copies it into the generated service worker.
            urlPattern: new RegExp(`^${PYODIDE_INDEX_URL.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}`),
            handler: "CacheFirst",
            options: {
              cacheName: PYODIDE_CACHE_NAME,
              cacheableResponse: { statuses: [200] },
              matchOptions: { ignoreVary: true },
            },
          },
        ],
      },
    }),
  ],
  worker: {
    format: "es",
  },
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
    environment: "node",
  },
});
