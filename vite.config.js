import { defineConfig } from "vite";
import { createApi } from "./server/api.js";

const devPort = 5173;
const previewPort = 4173;

function mountBlogApi(server, port) {
  server.middlewares.use(createApi({
    origin: `http://localhost:${port}`,
    secure: false,
  }));
}

export default defineConfig({
  server: {
    host: "localhost",
    port: devPort,
    strictPort: true,
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/data/**"],
    },
  },
  preview: { host: "localhost", port: previewPort, strictPort: true },
  plugins: [{
    name: "nayora-blog-api",
    configureServer(server) {
      mountBlogApi(server, devPort);
    },
    configurePreviewServer(server) {
      mountBlogApi(server, previewPort);
    },
  }],
});
