import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createApi } from "./api.js";

const origin = process.env.SITE_ORIGIN;
if (!origin || new URL(origin).protocol !== "https:" || new URL(origin).origin !== origin) {
  throw new Error("SITE_ORIGIN harus berisi origin HTTPS, misalnya https://domain-anda.id.");
}
const api = createApi({ origin, secure: true });
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  jpeg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  mp4: "video/mp4",
};
const port = Number(process.env.PORT ?? 4173);

const server = createServer((req, res) => {
  res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; media-src 'self' https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Strict-Transport-Security", "max-age=31536000");

  void api(req, res, async () => {
    const { pathname } = new URL("http://internal.invalid" + req.url);
    const asset = pathname.match(/^\/assets\/[a-zA-Z0-9_-]+\.(js|css|jpeg|png|svg|mp4)$/);
    const page = /^\/(?:blog(?:\/[a-z0-9-]{1,100})?|teams|admin(?:\/login)?)?\/?$/.test(pathname);
    if (!["GET", "HEAD"].includes(req.method) || (!asset && !page)) {
      res.writeHead(404).end("Tidak ditemukan");
      return;
    }

    try {
      const file = await readFile(new URL(`../dist${asset ? pathname : "/index.html"}`, import.meta.url));
      const headers = { "Content-Type": types[asset?.[1] ?? "html"], "Cache-Control": asset ? "public, max-age=31536000, immutable" : "no-store" };
      if (pathname.startsWith("/admin")) headers["X-Robots-Tag"] = "noindex, nofollow";
      if (asset?.[1] === "mp4") {
        headers["Accept-Ranges"] = "bytes";
        headers["Content-Length"] = file.length;
        const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
        if (req.method === "GET" && range && (range[1] || range[2])) {
          const start = range[1] ? Number(range[1]) : Math.max(0, file.length - Number(range[2]));
          const end = range[1] && range[2] ? Math.min(Number(range[2]), file.length - 1) : file.length - 1;
          if (start > end) {
            res.writeHead(416, { "Content-Range": `bytes */${file.length}` }).end();
            return;
          }
          headers["Content-Range"] = `bytes ${start}-${end}/${file.length}`;
          headers["Content-Length"] = end - start + 1;
          res.writeHead(206, headers).end(file.subarray(start, end + 1));
          return;
        }
      }
      res.writeHead(200, headers).end(req.method === "HEAD" ? undefined : file);
    } catch (error) {
      const status = error.code === "ENOENT" ? 404 : 500;
      res.writeHead(status).end("Halaman tidak tersedia");
    }
  });
});

server.requestTimeout = 30_000;
server.listen(port, "127.0.0.1", () => console.log(`Nayora listening at 127.0.0.1:${port}`));
