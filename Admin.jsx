import React, { useEffect, useState } from "react";
import { request } from "./api-client.js";
import { DraftGenerator } from "./DraftGenerator.jsx";
import { makeSlug } from "./post.js";
import { ArticleEditor } from "./ArticleEditor.jsx";
import { teamPhotoTypes } from "./site-content.js";
import { useUnsavedChanges } from "./useUnsavedChanges.js";
import nayoraIcon from "./assets/nayora-icon.svg?no-inline";
import "./login.css";

const endpoint = "/api/admin/posts";
const empty = { title: "", slug: "", excerpt: "", body: "", published: false };

export function AdminLogin({ themeControl }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    document.title = "Masuk Admin — Nayora Tech";
  }, []);

  async function login(event) {
    event.preventDefault();
    const { username, password } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await request("/api/admin/login", "POST", { username: username.trim(), password });
      location.replace("/admin");
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <main className="admin-login" aria-labelledby="login-title">
      <div className="login-shell">
        <aside className="login-brand">
          <a className="login-brand-link" href="/">
            <img src={nayoraIcon} width={36} height={36} alt="" />
            Nayora Tech
          </a>
          <div className="login-brand-copy">
            <p>CMS Blog</p>
            <span>Kelola draf dan artikel Blog Nayora dari satu tempat.</span>
          </div>
          <div className="login-brand-actions">
            <a className="login-back" href="/blog">Kembali ke blog</a>
            {themeControl}
          </div>
        </aside>
        <div className="login-panel">
          <h1 id="login-title">Masuk admin</h1>
          <p className="login-intro">Gunakan akun admin Nayora Tech.</p>
          {error && <p className="login-error" role="alert">{error}</p>}
          <form className="login-form" onSubmit={login} aria-busy={busy}>
            <div className="login-field">
              <label htmlFor="login-username">Nama pengguna</label>
              <input id="login-username" name="username" required maxLength={64} autoComplete="username" autoCapitalize="none" spellCheck={false} />
            </div>
            <div className="login-field">
              <label htmlFor="login-password">Kata sandi</label>
              <div className="login-password-row">
                <input id="login-password" type={showPassword ? "text" : "password"} name="password" required maxLength={256} autoComplete="current-password" />
                <button
                  type="button"
                  className="login-password-toggle"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-controls="login-password"
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    {showPassword ? (
                      <>
                        <path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                        <path d="M9.9 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a16 16 0 0 1-2.2 2.8M6.2 6.2A18 18 0 0 0 2 12s4 7 10 7c1.5 0 2.9-.4 4.1-1.1" />
                      </>
                    ) : (
                      <>
                        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </div>
            <button type="submit" className="login-submit" disabled={busy}>{busy ? "Memeriksa…" : "Masuk"}</button>
          </form>
        </div>
      </div>
    </main>
  );
}

export function Admin({ generator = false }) {
  const [posts, setPosts] = useState(null);
  const [editor, setEditor] = useState(() => !generator && new URLSearchParams(location.search).get("new") === "1" ? { ...empty } : null);
  const [original, setOriginal] = useState(editor);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [jsonMode, setJsonMode] = useState(() => new URLSearchParams(location.search).get("mode") === "json");
  const [jsonSource, setJsonSource] = useState("");
  const dirty = editor !== null && JSON.stringify(editor) !== JSON.stringify(original);

  useUnsavedChanges(dirty || Boolean(jsonSource.trim()));

  const refresh = async () => setPosts(await request(endpoint));

  useEffect(() => {
    document.title = generator ? "Generator Draf — Nayora CMS" : "Artikel — Nayora CMS";
    refresh().catch((failure) => {
      if (failure.status === 401) location.replace("/admin/login");
      else setError(failure.message);
    }).finally(() => setReady(true));
  }, [generator]);

  async function run(action) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (failure) {
      if (failure.status === 401) location.replace("/admin/login");
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    if (editor.published && editor.body.includes("[Tulis:")) {
      setError("Lengkapi petunjuk di dalam kerangka sebelum menerbitkan artikel.");
      return;
    }
    void run(async () => {
      const slug = editor.slug.trim() || original?.slug || makeSlug(editor.title, posts);
      await request(editor.id ? `${endpoint}/${editor.id}` : endpoint, editor.id ? "PUT" : "POST", { ...editor, slug, published: Boolean(editor.published) });
      if (jsonMode) setJsonSource("");
      setEditor(null);
      setOriginal(null);
      await refresh();
      setNotice(editor.published ? "Artikel tersimpan dan tampil di blog." : "Draf artikel tersimpan.");
    });
  }

  function importPosts(batch, publish) {
    if (publish && !confirm(`Terbitkan hingga ${batch.length} artikel ke blog publik sekarang? Duplikat akan dilewati.`)) return;
    void run(async () => {
      const { saved, skipped } = await request(`${endpoint}/import`, "POST", { posts: batch, published: publish });
      if (saved) setJsonSource("");
      const details = skipped.map(({ index, reason }) => `#${index} (${reason})`).join(", ");
      setNotice(`${saved} artikel ${publish ? "diterbitkan" : "disimpan sebagai draf"}. ${skipped.length} duplikat dilewati. ${details}`);
      window.scrollTo(0, 0);
      await refresh();
    });
  }

  function remove(post) {
    if (!confirm(`Hapus artikel “${post.title}” secara permanen?`)) return;
    void run(async () => {
      await request(`${endpoint}/${post.id}`, "DELETE");
      await refresh();
      setEditor((current) => current?.id === post.id ? null : current);
      setNotice("Artikel dihapus.");
    });
  }

  function openEditor(value, generated = false) {
    setError("");
    setNotice("");
    setOriginal(generated ? null : value);
    setEditor(value);
    if (generated) window.scrollTo(0, 0);
  }

  function closeEditor() {
    if (dirty && !confirm("Batalkan perubahan artikel yang belum disimpan?")) return;
    setEditor(null);
    setOriginal(null);
    setError("");
  }

  function uploadCover(file, maximum) {
    if (!teamPhotoTypes.includes(file.type) || !file.size || file.size > maximum) {
      setError("Pilih foto JPG, PNG, atau WebP yang ukurannya maksimal 3 MB.");
      return;
    }
    void run(async () => {
      const { url } = await request("/api/admin/site-images", "POST", file);
      setEditor((current) => ({ ...current, cover_url: url }));
      setNotice("Foto diunggah. Simpan artikel untuk menerapkan sampul.");
    });
  }

  const published = posts?.filter((post) => post.published).length ?? 0;
  const search = query.trim().toLocaleLowerCase("id");
  const visiblePosts = posts?.filter((post) => {
    const statusMatches = filter === "all" || Boolean(post.published) === (filter === "published");
    return statusMatches && `${post.title} ${post.slug}`.toLocaleLowerCase("id").includes(search);
  }) ?? [];

  return (
    <div className="cms-page admin-content">
        <header className="admin-page-heading">
          <div>
            {editor && <button type="button" className="admin-back-link" onClick={closeEditor} disabled={busy}>{generator ? "Kembali ke generator" : "Kembali ke daftar artikel"}</button>}
            <h1>{editor ? (editor.id ? "Edit artikel" : "Artikel baru") : generator ? "Generator draf" : "Artikel blog"}</h1>
            <p>{editor ? "Isi artikel, atur sampul, lalu pilih apakah akan disimpan sebagai draf atau diterbitkan."
              : generator ? "Buat kerangka dari topik atau masukkan artikel dalam format JSON. Periksa hasilnya di editor sebelum menyimpan."
              : "Buat, edit, atau hapus artikel yang tampil di Blog Nayora."}</p>
          </div>
          {!generator && ready && posts !== null && !editor && (
            <div className="admin-heading-actions">
              <a className="button cms-secondary" href="/admin?tab=generator">Buat dari kerangka</a>
              <a className="button cms-secondary" href="/admin?tab=generator&mode=json">Buat dari JSON</a>
              <button type="button" className="button button-primary" disabled={busy} onClick={() => openEditor({ ...empty })}>Artikel baru</button>
            </div>
          )}
        </header>
        {error && <p className="admin-feedback" role="alert">{error}</p>}
        {notice && <p className="admin-feedback admin-feedback-success" role="status">{notice}</p>}
        {!ready && <p role="status">Memeriksa sesi…</p>}
        {ready && posts !== null && (
          <>
            {!generator && !editor && (
              <dl className="admin-stats">
                <div><dt>Total artikel</dt><dd>{posts.length}</dd></div>
                <div><dt>Terbit</dt><dd>{published}</dd></div>
                <div><dt>Draf</dt><dd>{posts.length - published}</dd></div>
              </dl>
            )}
            {generator && !editor && (
              <DraftGenerator posts={posts} busy={busy} onImport={importPosts} onDraft={(draft) => openEditor(draft, true)}
                jsonMode={jsonMode} setJsonMode={setJsonMode} jsonSource={jsonSource} setJsonSource={setJsonSource} />
            )}
            {editor && (
              <ArticleEditor article={editor} wasPublished={Boolean(original?.published)} busy={busy}
                onChange={(key, value) => setEditor((current) => ({ ...current, [key]: value }))}
                onSlug={() => setEditor((current) => ({ ...current, slug: makeSlug(current.title, posts) }))}
                onUpload={uploadCover}
                onSave={save} onCancel={closeEditor} onDelete={editor.id ? () => remove(editor) : undefined}
              />
            )}
            {!generator && !editor && (
              <section className="admin-articles" aria-labelledby="admin-list-title">
                <h2 id="admin-list-title">Daftar artikel</h2>
                <div className="admin-filters">
                  <label>Cari artikel<input type="search" placeholder="Judul atau slug" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
                  <label>Status
                    <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                      <option value="all">Semua status</option>
                      <option value="published">Terbit</option>
                      <option value="draft">Draf</option>
                    </select>
                  </label>
                </div>
                {visiblePosts.length === 0 ? <p className="admin-empty" role="status">{posts.length ? "Tidak ada artikel yang cocok." : "Belum ada artikel."}</p> : (
                  <table className="admin-article-list">
                    <thead>
                      <tr><th scope="col">Judul</th><th scope="col">Status</th><th scope="col">Tindakan</th></tr>
                    </thead>
                    <tbody>
                      {visiblePosts.map((post) => (
                        <tr key={post.id}>
                          <th scope="row"><strong>{post.title}</strong><small className="admin-post-slug">{post.slug}</small></th>
                          <td><span className={post.published ? "admin-status is-published" : "admin-status"}>{post.published ? "Terbit" : "Draf"}</span></td>
                          <td>
                            <div className="admin-row-actions">
                              <button type="button" disabled={busy} onClick={() => run(async () => {
                                openEditor(await request(`${endpoint}/${post.id}`));
                              })}>Edit<span className="sr-only"> {post.title}</span></button>
                              {post.published === 1 && <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer">Lihat</a>}
                              <button type="button" className="admin-row-delete" disabled={busy} onClick={() => remove(post)}>
                                Hapus<span className="sr-only"> {post.title}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            )}
            {generator && !editor && notice && <a className="button cms-secondary" href="/admin">Buka daftar artikel</a>}
          </>
        )}
    </div>
  );
}
