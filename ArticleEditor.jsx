import React from "react";
import { maxTeamPhotoBytes, teamPhotoTypes, validSiteUrl } from "./site-content.js";

function ArticleField({ label, hint, field, value, onChange, rows, ...props }) {
  const inputId = `article-${field}`;
  const input = {
    ...props,
    id: inputId,
    value: value ?? "",
    onChange: (event) => onChange(field, event.target.value),
    "aria-describedby": hint ? `${inputId}-hint` : undefined,
  };
  return (
    <div className="cms-field">
      <label htmlFor={inputId}>{label}</label>
      {rows ? <textarea rows={rows} {...input} /> : <input {...input} />}
      {hint && <p className="cms-hint" id={`${inputId}-hint`}>{hint}</p>}
    </div>
  );
}

export function ArticleEditor({ article, wasPublished, busy, onChange, onSlug, onUpload, onSave, onCancel, onDelete }) {
  const field = (key) => ({ field: key, value: article[key], onChange });
  const submitLabel = article.published
    ? wasPublished ? "Simpan artikel" : "Terbitkan artikel"
    : wasPublished ? "Tarik dan simpan sebagai draf" : "Simpan draf";

  return (
    <form className="cms-form admin-editor" onSubmit={onSave} aria-busy={busy}>
      <fieldset disabled={busy}>
        <div className="admin-article-editor-grid">
          <fieldset className="cms-form-section">
            <legend>Isi artikel</legend>
            <ArticleField {...field("title")} label="Judul artikel" required maxLength={140} />
            <ArticleField {...field("excerpt")} label="Ringkasan" hint="Teks singkat di kartu daftar blog dan di bawah judul artikel." required maxLength={320} rows={3} />
            <ArticleField {...field("body")} label="Isi lengkap" hint="Pisahkan paragraf dengan satu baris kosong." required maxLength={25_000} rows={14} />
          </fieldset>
          <div>
            <fieldset className="cms-form-section">
              <legend>Alamat dan status</legend>
              <ArticleField
                {...field("slug")}
                label="Bagian akhir URL (slug)"
                hint={wasPublished ? "Mengubah slug juga mengubah alamat artikel yang sudah dibagikan." : "Kosongkan agar URL dibuat dari judul saat disimpan."}
                maxLength={100}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
              />
              {article.slug && <p className="cms-hint admin-slug-preview">/blog/{article.slug}</p>}
              {!article.id && (
                <button type="button" className="admin-back-link" disabled={!article.title.trim()} onClick={onSlug}>Buat URL dari judul</button>
              )}
              <label>Status setelah disimpan
                <select value={article.published ? "published" : "draft"} onChange={(event) => onChange("published", event.target.value === "published")}>
                  <option value="draft">Draf — hanya terlihat di CMS</option>
                  <option value="published">Terbit — terlihat di blog publik</option>
                </select>
              </label>
            </fieldset>
            <fieldset className="cms-form-section">
              <legend>Foto sampul</legend>
              {article.cover_url && validSiteUrl(article.cover_url, "media") && (
                <img className="admin-cover-preview" src={article.cover_url} alt={article.cover_alt || "Pratinjau foto sampul"} />
              )}
              <label>Unggah foto
                <input
                  type="file"
                  accept={teamPhotoTypes.join(",")}
                  onChange={(event) => {
                    const input = event.currentTarget;
                    const file = input.files?.[0];
                    input.value = "";
                    if (file) onUpload(file, maxTeamPhotoBytes);
                  }}
                />
              </label>
              <p className="cms-hint">JPG, PNG, atau WebP hingga 3 MB. Kamu juga bisa memakai URL foto.</p>
              <ArticleField {...field("cover_url")} label="URL foto sampul" maxLength={1024} />
              <ArticleField {...field("cover_alt")} label="Deskripsi foto (teks alternatif)" maxLength={240} />
              <ArticleField {...field("cover_credit")} label="Kredit fotografer" maxLength={160} />
              <ArticleField {...field("cover_source")} label="Tautan sumber foto" maxLength={1024} />
            </fieldset>
          </div>
        </div>
        <div className="admin-save-bar">
          {onDelete ? <button type="button" className="button cms-secondary cms-delete" onClick={onDelete}>Hapus artikel</button> : <span />}
          <div className="cms-actions">
            <button type="button" className="button cms-secondary" onClick={onCancel}>Batal</button>
            <button className="button button-primary">{busy ? "Memproses…" : submitLabel}</button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}
