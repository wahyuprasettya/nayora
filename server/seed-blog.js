import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { openDatabase } from "./database.js";
import { samplePosts } from "./sample-posts.js";

const db = openDatabase();
const find = db.prepare("SELECT 1 FROM posts WHERE slug = ?");
const addImage = db.prepare("INSERT INTO site_images (id, media_type, body) VALUES (?, 'image/jpeg', ?)");
const addPost = db.prepare(`
  INSERT INTO posts (slug, title, excerpt, body, published, published_at, cover_url, cover_alt, cover_credit, cover_source)
  VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
`);

let added = 0;
db.exec("BEGIN IMMEDIATE");
try {
  for (const [index, post] of samplePosts.entries()) {
    if (find.get(post.slug)) continue;
    const photo = readFileSync(new URL(`../assets/blog-${post.image}.jpeg`, import.meta.url));
    const id = randomBytes(16).toString("hex");
    addImage.run(id, photo);
    const publishedAt = new Date(Date.now() - index * 1000).toISOString();
    addPost.run(post.slug, post.title, post.excerpt, post.body, publishedAt, `/api/site-images/${id}`, post.alt, post.credit, post.source);
    added++;
  }
  db.exec("COMMIT");
  console.log(`${added} artikel contoh ditambahkan. ${samplePosts.length - added} sudah ada dan tidak diubah.`);
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
} finally {
  db.close();
}
