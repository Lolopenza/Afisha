import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Бэкенд, к которому Vite проксирует запросы; без CORS до этапа 4
const target = process.env.API_TARGET ?? "http://localhost:1616";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "store-preload",
      transformIndexHtml(_, ctx) {
        const scripts = Object.keys(ctx.bundle ?? {})
          .filter(
            (file) =>
              /^assets\/(Shop|problem)-.*\.js$/.test(file) ||
              (process.env.VITE_DEMO === "on" &&
                /^assets\/demo-.*\.js$/.test(file)),
          )
          .map((file) => ({
            tag: "link",
            attrs: { rel: "modulepreload", href: "/" + file },
          }));
        return process.env.VITE_DEMO === "on"
          ? [
              ...scripts,
              {
                tag: "link",
                attrs: {
                  rel: "preload",
                  as: "image",
                  href: "/art/live.webp",
                  fetchpriority: "high",
                },
              },
            ]
          : scripts;
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      "/api": target,
      "/v3": target,
      "/swagger-ui": target,
    },
  },
});
