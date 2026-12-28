import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Serves the same API as production during `vite` and `vite preview`, on a local embedded database.
const api = () => {
  // Braces matter: Vite would call a returned value as a late hook.
  const mount = (server) => {
    process.env.LOCAL_DB = "1";
    server.middlewares.use(async (req, res, next) => {
      if (!/\/api(\/|$)/.test(req.url.split("?")[0])) return next();
      const { nodeHandler } = await import("./server/app.js");
      nodeHandler(req, res);
    });
  };
  return { name: "local-api", configureServer: mount, configurePreviewServer: mount };
};

export default defineConfig({
  plugins: [react(), api()],
  base: process.env.VERCEL ? "/" : "/React-Concepts/",
  // The exercise sandbox runs in an isolated frame, so its scripts are fetched cross-origin.
  server: { cors: true },
  preview: { cors: true },
  build: {
    rolldownOptions: { input: { main: "index.html", sandbox: "sandbox.html" } },
  },
});
