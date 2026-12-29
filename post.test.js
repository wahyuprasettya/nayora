import assert from "node:assert/strict";
import test from "node:test";
import { draftFromJson, validatePost } from "./post.js";

const article = { title: "Kopi susu", body: "Paragraf satu.\n\nParagraf dua." };
const posts = [{ slug: "kopi-susu" }];
const generate = (fields) => draftFromJson(JSON.stringify({ ...article, ...fields }), posts);

test("JSON creates a new unpublished draft with a unique slug and an excerpt", () => {
  const draft = generate({ id: 12, published: true, published_at: "2025-01-01" });
  assert.equal(draft.slug, "kopi-susu-2");
  assert.equal(draft.excerpt, "Paragraf satu.");
  assert.equal(draft.body, article.body);
  assert.equal(draft.published, false);
  assert.ok(!("id" in draft) && !("published_at" in draft));
});

test("paragraphs, custom metadata and cover fields survive conversion", () => {
  const fields = {
    slug: "resep-kopi", excerpt: "Resep sederhana.",
    cover_url: "https://example.com/kopi.jpg", cover_alt: "Kopi",
    cover_credit: "Studio", cover_source: "https://example.com",
  };
  const draft = generate({ ...fields, body: [" Paragraf satu.", "Paragraf dua. "] });
  assert.deepEqual(draft, { ...article, ...fields, published: false });
});

test("generated excerpt fits the editor without splitting an emoji", () => {
  const { excerpt } = generate({ body: "a".repeat(318) + "🌱 lagi" });
  assert.equal(excerpt, "a".repeat(318) + "…");
});

test("invalid JSON and invalid article fields are rejected", () => {
  assert.throws(() => draftFromJson("{", posts), /JSON tidak valid/);
  for (const source of ["null", "42"]) {
    assert.throws(() => draftFromJson(source, posts), /satu objek/);
  }
  for (const [fields, message] of [
    [{ title: " " }, /title/], [{ body: [] }, /body/], [{ body: ["Satu", 2] }, /body/],
    [{ body: "a".repeat(25_001) }, /body/], [{ excerpt: "a".repeat(321) }, /excerpt/],
    [{ slug: "kopi-susu" }, /sudah dipakai/], [{ slug: "URL!" }, /Slug/],
    [{ cover_url: "javascript:alert(1)" }, /sampul/], [{ cover_source: "http://example.com" }, /HTTPS/],
  ]) assert.throws(() => generate(fields), message);
});

test("API still requires explicit publication status and preserves existing cover data", () => {
  const input = { ...article, slug: "kopi", excerpt: "Resep" };
  assert.throws(() => validatePost(input), { status: 400 });
  const updated = validatePost({ ...input, published: true }, { cover_alt: "Kopi" });
  assert.equal(updated.published, true);
  assert.equal(updated.cover_alt, "Kopi");
});

test("bulk import skips duplicate slugs, titles and bodies across batches and retries", async () => {
  const { openDatabase } = await import("./server/database.js");
  const { savePosts } = await import("./server/api.js");
  const db = openDatabase(":memory:");
  try {
    const batch = draftFromJson(JSON.stringify([
      article,
      { title: "KOPI   SUSU", slug: "kopi-lain", body: "Berbeda" },
      { title: "Teh", body: "PARAGRAF SATU. paragraf dua." },
      { title: "Jus", slug: "kopi-susu", body: "Jus jeruk" },
      { title: "Es", body: "Es batu" },
    ]), []);
    const result = savePosts(db, batch);
    assert.equal(result.saved, 2);
    assert.deepEqual(result.skipped.map(row => row.index), [2, 3, 4]);
    assert.equal(savePosts(db, batch).saved, 0);
    const original = db.prepare("SELECT * FROM posts WHERE id=1").get();
    assert.equal(savePosts(db, [batch[0]], original).saved, 1);
    assert.equal(savePosts(db, [batch[4]], original).saved, 0);
    const unique = Array.from({length: 100}, (_, i) => ({title: "Artikel " + i, body: "Isi " + i}));
    const full = draftFromJson(JSON.stringify(unique), []);
    assert.throws(() => savePosts(db, [full[0], {...full[1], published:true, body:"[Tulis: ...]"}]));
    assert.equal(savePosts(db, full).saved, 100);
    assert.equal(savePosts(db, full).saved, 0);
    assert.throws(() => draftFromJson(JSON.stringify([...unique, article]), []), /100/);
    assert.throws(() => draftFromJson("[]", []), /100/);
  } finally {
    db.close();
  }
});
