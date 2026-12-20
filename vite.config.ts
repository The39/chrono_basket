import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["icon-192.png", "icon-512.png", "ball.webp"],
      manifest: {
        name: "Basket Chrono",
        short_name: "Basket Chrono",
        lang: "fr",
        start_url: "./",
        scope: "./",
        display: "standalone",
        theme_color: "#0c0e12",
        background_color: "#0c0e12",
        icons: [
          {
            src: "./icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "./icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,woff,woff2}"],
        navigateFallback: "index.html",
      },
      devOptions: {
        enabled: true,
      },
    }),
  ],
});
