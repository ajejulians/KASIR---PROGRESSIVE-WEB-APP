import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { VitePWA } from "vite-plugin-pwa"
import { resolve } from "path"
import { readFileSync, writeFileSync } from "fs"

export default defineConfig({
  base: "/static/",

  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["**/*.{js,css,html,ico,png,svg,woff2}"],

      manifest: {
        name: "PWA Kasir",
        short_name: "Kasir",
        description: "Aplikasi Kasir dan Dashboard Warung",
        theme_color: "#2563eb",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait-primary",
        start_url: "/",
        icons: [
          {
            src: "/static/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/static/icons/icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },

      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        runtimeCaching: [
          {
            urlPattern: /^https?:\/\/.*\/api\/products\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "api-products",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24,
              },
            },
          },
        ],
      },
    }),

    {
      name: "django-template",
      closeBundle() {
        const outDir = resolve(__dirname, "../backend/static_frontend")
        const builtHtml = resolve(outDir, "index.html")
        const template = resolve(__dirname, "../backend/templates/index.html")

        try {
          let html = readFileSync(builtHtml, "utf-8")

          html = html.replace(
            /(href|src)="\/static\/([^"]+)"/g,
            (_, attr, path) => `${attr}="{% static '${path}' %}"`,
          )

          if (!html.includes("{% load static %}")) {
            html = html.replace("<head>", "<head>\n    {% load static %}")
          }

          writeFileSync(template, html, "utf-8")
          console.log("[django-template] index.html written to backend/templates/")
        } catch {
          // silently skip if build doesn't produce index.html
        }
      },
    },
  ],

  build: {
    outDir: resolve(__dirname, "../backend/static_frontend"),
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      input: resolve(__dirname, "index.html"),
    },
  },

  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
})
