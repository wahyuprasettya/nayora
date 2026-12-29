import { validSiteUrl } from "./site-content.js";

function invalidPost(message) {
  return Object.assign(new Error(message), { status: 400 });
}

export function validatePost(input, existing) {
  const limits = { title: 140, slug: 100, excerpt: 320, body: 25_000 };
  const post = {};
  for (const [key, limit] of Object.entries(limits)) {
    const value = input?.[key];
    if (typeof value !== "string" || !value.trim() || value.length > limit) {
      throw invalidPost(`Kolom ${key} wajib diisi, maksimal ${limit} karakter.`);
    }
    post[key] = value.trim();
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) throw invalidPost("Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.");
  if (typeof input.published !== "boolean") throw invalidPost("Status penerbitan tidak valid.");
  const coverLimits = { cover_url: 1024, cover_alt: 240, cover_credit: 160, cover_source: 1024 };
  for (const [key, limit] of Object.entries(coverLimits)) {
    const value = input[key] === undefined ? existing?.[key] ?? "" : input[key];
    if (typeof value !== "string" || value.length > limit) throw invalidPost(`Kolom ${key} tidak valid.`);
    post[key] = value.trim();
  }
  if (post.cover_url && !validSiteUrl(post.cover_url, "media")) throw invalidPost("URL sampul tidak valid.");
  if (post.cover_source && (!post.cover_source.startsWith("https://") || !validSiteUrl(post.cover_source, "link"))) {
    throw invalidPost("Tautan sumber foto harus berupa URL HTTPS.");
  }
  return { ...post, published: input.published };
}

export function makeSlug(title, posts) {
  const base = title.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 92).replace(/-+$/g, "") || "artikel";
  const reserved = new Set(posts.map((post) => post.slug));
  let slug = base;
  for (let i = 2; reserved.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

export function draftFromJson(source, posts) {
  let input;
  try {
    input = JSON.parse(source.trim());
  } catch {
    throw invalidPost("JSON tidak valid. Periksa tanda kutip, koma, dan kurung kurawal.");
  }
  if (!Array.isArray(input)) return makeDraft(input, posts);
  if (!input.length || input.length > 100) throw invalidPost("Masukkan 1–100 artikel dalam satu daftar.");
  return input.map((entry, index) => {
    try {
      return makeDraft(entry, []);
    } catch (error) {
      throw invalidPost(`Artikel ke-${index + 1}: ${error.message}`);
    }
  });
}

function makeDraft(input, posts) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw invalidPost("Masukkan satu objek JSON untuk satu artikel.");
  }

  let { title, body, slug, excerpt } = input;
  if (Array.isArray(body)) {
    if (!body.length || body.some((paragraph) => typeof paragraph !== "string" || !paragraph.trim())) {
      throw invalidPost("Setiap paragraf di body harus berupa teks yang tidak kosong.");
    }
    body = body.map((paragraph) => paragraph.trim()).join("\n\n");
  }
  if (typeof body !== "string" || !body.trim()) {
    throw invalidPost("Isi body dengan teks atau daftar paragraf.");
  }
  if (excerpt === undefined || excerpt === "") {
    const first = body.trim().split(/\n\s*\n/, 1)[0].replace(/\s+/g, " ");
    excerpt = first.length > 320 ? first.slice(0, 319).replace(/[\uD800-\uDBFF]$/, "").trimEnd() + "…" : first;
  }
  if ((slug === undefined || slug === "") && typeof title === "string") {
    slug = makeSlug(title, posts);
  }

  // Only validated article fields reach the editor. Imported IDs and publication status are ignored.
  const draft = validatePost({ ...input, body, slug, excerpt, published: false });
  if (posts.some((post) => post.slug === draft.slug)) {
    throw invalidPost("Slug sudah dipakai. Ubah atau hapus kolom slug agar URL dibuat otomatis.");
  }
  return draft;
}
