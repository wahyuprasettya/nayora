import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { validatePost } from "../post.js";
import { openDatabase } from "./database.js";
import { defaultText, editableText, legacyProductHeadingParts, maxSiteText, maxSiteUrl, maxTeamPhotoBytes, productHeadingKey, siteSettings, teamPhotoTypes, validSiteSetting } from "../site-content.js";
import { typographyPages, validTypographyValue } from "../typography.js";

const sessionLifetime = 8 * 60 * 60;
const pageSize = 6;

export function createApi({ origin, secure, file = "data/blog.sqlite" }) {
  const username = process.env.CMS_USERNAME ?? "admin";
  if (!/^[a-zA-Z0-9._-]{1,64}$/.test(username)) {
    throw new Error("CMS_USERNAME harus terdiri dari 1–64 huruf, angka, titik, garis bawah, atau tanda hubung.");
  }
  const password = process.env.CMS_PASSWORD;
  if (password && (password.length < 16 || password.length > 256)) {
    throw new Error("CMS_PASSWORD harus terdiri dari 16–256 karakter.");
  }
  const salt = randomBytes(32);
  const passwordHash = password ? scryptSync(password, salt, 64) : null;
  const db = openDatabase(file);
  const selectContent = db.prepare("SELECT revision, data FROM site_content WHERE id = 1");
  const updateContent = db.prepare("UPDATE site_content SET revision = revision + 1, data = ? WHERE id = 1 AND revision = ?");
  const insertImage = db.prepare("INSERT INTO site_images (id, media_type, body) VALUES (?, ?, ?)");
  const selectImage = db.prepare("SELECT media_type, body FROM site_images WHERE id = ?");
  const imageInUse = db.prepare(`
    SELECT 1 FROM site_content, json_each(site_content.data, '$.settings') WHERE value = ?
    UNION ALL SELECT 1 FROM posts WHERE published = 1 AND cover_url = ?
    LIMIT 1
  `);
  function readContent() {
    const { revision, data } = selectContent.get();
    const content = JSON.parse(data);
    delete content.settings.heroLogo;
    delete content.settings.teamOwnerPhoto;
    delete content.settings.testimonialWebImage;
    delete content.settings.testimonialPromptImage;
    for (const language of ["id", "en"]) {
      delete content.text[language]["Logo Nayora Tech — Innovate, Grow, Prosper"];
      delete content.text[language]["Profil contoh"];
      delete content.text[language]["Foto ilustrasi"];
      delete content.text[language]["Contoh testimoni"];
      delete content.text[language]["Indonesia / GMT+7"];
      delete content.text[language]["Kutipan ilustratif, bukan ulasan dari klien nyata."];
      normalizeProductHeading(content.text[language], language);
    }
    return { revision, ...content, typography: content.typography ?? {} };
  }
  const sessions = new Map();
  const attempts = new Map();
  const cookieName = secure ? "__Host-nayora" : "nayora-dev";
  const cookie = (value, age) => `${cookieName}=${value}; Max-Age=${age}; Path=/; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}`;

  return async function api(req, res, next) {
    const url = new URL("http://internal.invalid" + req.url);
    const path = url.pathname;
    if (!path.startsWith("/api/")) return next();

    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const send = (status, value) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(value));
    };
    const fail = (status, message) => send(status, { error: message });
    const method = req.method;
    const now = Date.now();
    const token = req.headers.cookie?.split(/;\s*/).find((part) => part.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
    const authenticated = token && sessions.get(token) > now;

    try {
      if (method !== "GET" && req.headers.origin !== origin) {
        return fail(403, "Asal permintaan ditolak.");
      }

      if (method === "GET" && path === "/api/site-content") return send(200, readContent());

      const image = method === "GET" && path.match(/^\/api\/site-images\/([a-f0-9]{32})$/);
      if (image) {
        if (!authenticated && !imageInUse.get(path, path)) return fail(404, "Foto tidak ditemukan.");
        const stored = selectImage.get(image[1]);
        if (!stored) return fail(404, "Foto tidak ditemukan.");
        res.writeHead(200, {
          "Content-Type": stored.media_type,
          "Content-Length": stored.body.byteLength,
          "Cross-Origin-Resource-Policy": "same-origin",
        });
        res.end(stored.body);
        return;
      }

      if (method === "GET" && path === "/api/posts") {
        const requested = url.searchParams.get("page") ?? "1";
        if (!/^[1-9]\d{0,8}$/.test(requested)) return fail(400, "Halaman tidak valid.");
        const { total } = db.prepare("SELECT count(*) AS total FROM posts WHERE published = 1").get();
        const pages = Math.max(1, Math.ceil(total / pageSize));
        const page = Number(requested);
        if (page > pages) return fail(404, "Halaman tidak ditemukan.");
        const posts = db.prepare(`
          SELECT slug, title, excerpt, published_at, cover_url, cover_alt FROM posts WHERE published = 1
          ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?
        `).all(pageSize, (page - 1) * pageSize);
        return send(200, { posts, page, pages });
      }

      const publicPost = path.match(/^\/api\/posts\/([a-z0-9-]{1,100})$/);
      if (method === "GET" && publicPost) {
        const post = db.prepare(`
          SELECT slug, title, excerpt, body, published_at, cover_url, cover_alt, cover_credit, cover_source
          FROM posts WHERE slug = ? AND published = 1
        `).get(publicPost[1]);
        return post ? send(200, post) : fail(404, "Artikel tidak ditemukan.");
      }

      if (!path.startsWith("/api/admin/")) return fail(404, "Rute tidak ditemukan.");
      if (!passwordHash) return fail(503, "CMS belum dikonfigurasi.");
      if (method === "POST" && path === "/api/admin/login") {
        const input = await readJson(req);
        for (const [key, item] of attempts) if (item.until <= now) attempts.delete(key);
        const address = req.socket.remoteAddress;
        const ip = attempts.get(address) ?? { count: 0, until: now + 15 * 60_000 };
        const global = attempts.get("all") ?? { count: 0, until: now + 15 * 60_000 };
        if (ip.count >= 8 || global.count >= 60) return fail(429, "Terlalu banyak percobaan. Coba lagi dalam 15 menit.");
        const passwordValid = typeof input?.password === "string" && input.password.length <= 256 &&
          timingSafeEqual(scryptSync(input.password, salt, 64), passwordHash);
        if (!passwordValid || input?.username !== username) {
          ip.count++;
          global.count++;
          attempts.set(address, ip);
          attempts.set("all", global);
          return fail(401, "Nama pengguna atau kata sandi salah.");
        }
        attempts.delete(address);
        for (const [key, expires] of sessions) if (expires <= now) sessions.delete(key);
        sessions.delete(token);
        if (sessions.size >= 100) sessions.delete(sessions.keys().next().value);
        const session = randomBytes(32).toString("hex");
        sessions.set(session, now + sessionLifetime * 1000);
        res.setHeader("Set-Cookie", cookie(session, sessionLifetime));
        return send(200, { ok: true });
      }

      if (!authenticated) return fail(401, "Silakan masuk.");
      if (method === "POST" && path === "/api/admin/site-images") {
        const type = req.headers["content-type"];
        if (!teamPhotoTypes.includes(type)) return fail(415, "Pilih foto JPG, PNG, atau WebP.");
        const photo = await readBody(req, maxTeamPhotoBytes);
        if (!matchesPhotoType(photo, type)) return fail(400, "Isi file tidak cocok dengan format foto.");
        const id = randomBytes(16).toString("hex");
        insertImage.run(id, type, photo);
        return send(201, { url: `/api/site-images/${id}` });
      }
      if (path === "/api/admin/site-content") {
        if (method === "GET") return send(200, readContent());
        if (method === "PUT") {
          const { revision, ...content } = validateSiteContent(await readJson(req, 768 * 1024));
          content.typography ??= readContent().typography;
          if (updateContent.run(JSON.stringify(content), revision).changes !== 1) {
            return fail(409, "Konten telah diperbarui di sesi lain. Muat ulang editor sebelum menyimpan.");
          }
          return send(200, readContent());
        }
      }
      if (method === "POST" && path === "/api/admin/logout") {
        sessions.delete(token);
        res.setHeader("Set-Cookie", cookie("", 0));
        return send(200, { ok: true });
      }
      if (method === "GET" && path === "/api/admin/posts") {
        return send(200, db.prepare("SELECT id, title, slug, published FROM posts ORDER BY id DESC").all());
      }

      if (method === "POST" && path === "/api/admin/posts/import") {
        const data = await readJson(req, 12 * 1024 * 1024);
        if (!Array.isArray(data?.posts) || !data.posts.length || data.posts.length > 100 || typeof data.published !== "boolean") {
          throw badRequest("Kirim 1–100 artikel dan pilih status penerbitan.");
        }
        const posts = data.posts.map((input) => validatePost({ ...input, published: data.published }));
        return send(200, savePosts(db, posts));
      }

      const item = path.match(/^\/api\/admin\/posts\/([1-9]\d{0,14})$/);
      const id = item ? Number(item[1]) : null;
      const existing = id && db.prepare("SELECT * FROM posts WHERE id = ?").get(id);
      if (item && !existing) return fail(404, "Artikel tidak ditemukan.");
      if (item && method === "GET") return send(200, existing);
      if (item && method === "DELETE") {
        db.prepare("DELETE FROM posts WHERE id = ?").run(id);
        return send(200, { ok: true });
      }
      if ((method === "POST" && path === "/api/admin/posts") || (method === "PUT" && item)) {
        const post = validatePost(await readJson(req), existing);
        const { skipped } = savePosts(db, [post], existing);
        if (skipped.length) return fail(409, `Artikel duplikat. ${skipped[0].reason} sudah dipakai.`);
        return send(existing ? 200 : 201, { ok: true });
      }
      return fail(404, "Rute tidak ditemukan.");
    } catch (error) {
      if (error.status) return fail(error.status, error.message);
      if (error.errcode === 2067) return fail(409, "Slug sudah dipakai.");
      console.error(error);
      return fail(500, "Terjadi kesalahan server.");
    }
  };
}

function badRequest(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function readJson(req, maxBytes = 384 * 1024) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
    throw badRequest("Gunakan format JSON.", 415);
  }
  const body = await readBody(req, maxBytes);
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    throw badRequest("JSON tidak valid.");
  }
}

async function readBody(req, maxBytes) {
  if (Number(req.headers["content-length"]) > maxBytes) throw badRequest("Data terlalu besar.", 413);
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBytes) throw badRequest("Data terlalu besar.", 413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

function normalizeProductHeading(text, language) {
  if (legacyProductHeadingParts.some((part) => text[part]?.trim())) {
    text[productHeadingKey] ||= legacyProductHeadingParts.map((part) => text[part] || defaultText(part, language)).join(" ");
  }
  for (const part of legacyProductHeadingParts) delete text[part];
}

function matchesPhotoType(photo, type) {
  if (type === "image/png") {
    return photo.length >= 45 && photo.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
      && photo.toString("ascii", 12, 16) === "IHDR" && photo.toString("ascii", photo.length - 8, photo.length - 4) === "IEND";
  }
  if (type === "image/jpeg") {
    return photo.length >= 12 && photo.subarray(0, 3).toString("hex") === "ffd8ff" && photo.subarray(-2).toString("hex") === "ffd9";
  }
  return photo.length >= 20 && photo.toString("ascii", 0, 4) === "RIFF"
    && photo.readUInt32LE(4) === photo.length - 8 && photo.toString("ascii", 8, 12) === "WEBP"
    && ["VP8 ", "VP8L", "VP8X"].includes(photo.toString("ascii", 12, 16));
}

function validateSiteContent(input) {
  const record = (value) => value && typeof value === "object" && !Array.isArray(value);
  if (!Number.isSafeInteger(input?.revision) || input.revision < 0 ||
      !record(input.text?.id) || !record(input.text?.en) || !record(input.settings)) {
    throw badRequest("Format konten website tidak valid.");
  }
  const text = { id: {}, en: {} };
  for (const language of ["id", "en"]) {
    for (const [key, value] of Object.entries(input.text[language])) {
      const limit = key === productHeadingKey ? maxSiteText * legacyProductHeadingParts.length + 1 : maxSiteText;
      if (!editableText.has(key) || typeof value !== "string" || value.length > limit) {
        throw badRequest("Kolom teks tidak valid atau terlalu panjang.");
      }
      if (value.trim()) text[language][key] = value.trim();
    }
    normalizeProductHeading(text[language], language);
  }
  const settings = {};
  for (const [key, value] of Object.entries(input.settings)) {
    if (!Object.hasOwn(siteSettings, key) || typeof value !== "string" || value.length > maxSiteUrl) {
      throw badRequest("Pengaturan tautan atau media tidak valid.");
    }
    const url = value.trim();
    if (!url) continue;
    if (!validSiteSetting(url, siteSettings[key][3])) throw badRequest(`Nilai tidak valid: ${siteSettings[key][1]}.`);
    settings[key] = url;
  }
  let typography;
  if (input.typography !== undefined) {
    if (!record(input.typography)) throw badRequest("Format tipografi tidak valid.");
    typography = {};
    for (const [page, fields] of Object.entries(input.typography)) {
      if (!Object.hasOwn(typographyPages, page) || !record(fields)) {
        throw badRequest("Halaman pengaturan tipografi tidak valid.");
      }
      typography[page] = {};
      for (const [field, value] of Object.entries(fields)) {
        if (!validTypographyValue(field, value)) throw badRequest("Pilihan tipografi tidak valid.");
        typography[page][field] = value;
      }
    }
  }
  return { revision: input.revision, text, settings, typography };
}

function normalizeText(text) {
  return text.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

export function savePosts(db, posts, existing) {
  const titles = new Set();
  const bodies = new Set();
  const slugs = new Set();
  const skipped = [];
  function remember(post) {
    slugs.add(post.slug);
    titles.add(normalizeText(post.title));
    bodies.add(normalizeText(post.body));
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const row of db.prepare("SELECT slug,title,body FROM posts WHERE id != ?").iterate(existing?.id ?? 0)) {
      remember(row);
    }
    const insert = db.prepare(`
      INSERT INTO posts (slug,title,excerpt,body,published,published_at,cover_url,cover_alt,cover_credit,cover_source)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `);
    for (const [index, post] of posts.entries()) {
      const reason = slugs.has(post.slug) ? "Slug" : titles.has(normalizeText(post.title)) ? "Judul"
        : bodies.has(normalizeText(post.body)) ? "Isi artikel" : null;
      if (reason) {
        skipped.push({ index: index + 1, reason });
        continue;
      }
      if (post.published && post.body.includes("[Tulis:")) {
        throw badRequest(`Artikel ke-${index + 1} masih berisi petunjuk kerangka.`);
      }
      const fields = [
        post.slug, post.title, post.excerpt, post.body, Number(post.published),
        post.published ? existing?.published_at ?? new Date().toISOString() : null,
        post.cover_url, post.cover_alt, post.cover_credit, post.cover_source,
      ];
      if (existing) {
        db.prepare(`
          UPDATE posts SET slug=?, title=?, excerpt=?, body=?, published=?, published_at=?,
          cover_url=?, cover_alt=?, cover_credit=?, cover_source=? WHERE id=?
        `).run(...fields, existing.id);
      } else {
        insert.run(...fields);
      }
      remember(post);
    }
    db.exec("COMMIT");
    return { saved: posts.length - skipped.length, skipped };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
