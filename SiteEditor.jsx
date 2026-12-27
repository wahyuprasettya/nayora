import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { contentPages } from "./admin-content-map.js";
import { request } from "./api-client.js";
import { defaultText, maxSiteText, maxSiteUrl, maxTeamPhotoBytes, siteSettings, teamPhotoTypes, validSiteSetting, validSiteUrl } from "./site-content.js";
import { applyTypography, typographyFields, typographyOptions, typographyPages } from "./typography.js";
import { useUnsavedChanges } from "./useUnsavedChanges.js";

const endpoint = "/api/admin/site-content";

function hasOverrides(content, row) {
  return row.textKeys.some((key) => content.text.id[key]?.trim() || content.text.en[key]?.trim())
    || row.settingKeys.some((key) => content.settings[key]?.trim());
}

function TypographyEditor({ value, onChange }) {
  const [page, setPage] = useState("global");
  const preview = useRef(null);

  useLayoutEffect(() => {
    applyTypography(preview.current, value, page);
  }, [page, value]);

  function changeField(field, selected) {
    const next = { ...value[page] };
    if (selected) next[field] = selected;
    else delete next[field];
    onChange({ ...value, [page]: next });
  }

  return (
    <>
      <label>Cakupan
        <select value={page} onChange={(event) => setPage(event.target.value)}>
          {Object.entries(typographyPages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <p className="cms-hint">Atur font dan ukuran untuk judul, isi, dan label. Pengaturan per halaman mengikuti pilihan global sampai Anda mengubahnya.</p>
      <div className="site-editor-controls">
        {Object.entries(typographyFields).map(([field, { label }]) => (
          <label key={field}>{label}
            <select value={value[page]?.[field] ?? ""} onChange={(event) => changeField(field, event.target.value)}>
              <option value="">{page === "global" ? "Bawaan Nayora" : "Ikuti pengaturan global"}</option>
              {typographyOptions(field).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="typography-preview" ref={preview} aria-label="Pratinjau tipografi">
        <p className="section-label">Pratinjau</p>
        <h2>Ide baik layak tampil meyakinkan.</h2>
        <p>Nayora Tech membantu bisnis lokal membangun website dan membuat konten.</p>
      </div>
    </>
  );
}

function TextField({ field, language, value, onChange }) {
  const [key, label, hint, limit] = field;
  const id = useId();
  const fallback = defaultText(key, language);
  const props = {
    id,
    maxLength: limit ?? maxSiteText,
    value: value ?? fallback,
    onChange: (event) => onChange(key, event.target.value),
    "aria-describedby": hint ? `${id}-hint` : undefined,
  };
  return (
    <div className="cms-field">
      <label htmlFor={id}>{label}</label>
      {fallback.length > 75 && !limit ? <textarea rows={3} {...props} /> : <input {...props} />}
      {hint && <p className="cms-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

function SettingsFields({ row, settings, onChange, onUpload, uploading }) {
  if (!row.settingKeys.length) return null;

  return (
    <fieldset className="cms-form-section">
      <legend>Tautan dan media</legend>
      <p className="cms-hint">Berlaku untuk versi Indonesia dan Inggris.</p>
      {row.settingKeys.map((key) => {
        const [, label, fallback, kind] = siteSettings[key];
        const value = settings[key] ?? fallback;
        if (key === row.photoKey) {
          return (
            <div className="admin-photo-upload" key={key}>
              {value && validSiteUrl(value, "media") && <img src={value} width={72} height={72} alt="Pratinjau foto anggota tim" />}
              <label>Foto
                <input type="file" accept={teamPhotoTypes.join(",")} onChange={(event) => onUpload(event, key)} />
              </label>
              <p className="cms-hint" role={uploading ? "status" : undefined}>
                {uploading ? "Mengunggah foto…" : "JPG, PNG, atau WebP, maksimal 3 MB."}
              </p>
              <label>URL foto (opsional)
                <input maxLength={maxSiteUrl} value={value} placeholder="https://…" onChange={(event) => onChange(key, event.target.value)} />
              </label>
            </div>
          );
        }
        return (
          <label key={key}>{label}
            <input
              type={kind === "phone" ? "tel" : "text"}
              maxLength={maxSiteUrl}
              value={value}
              placeholder={kind === "media" ? "URL HTTPS" : undefined}
              onChange={(event) => onChange(key, event.target.value)}
            />
          </label>
        );
      })}
    </fieldset>
  );
}

export function SiteEditor({ onSavedTypography, typographyOnly = false }) {
  const [content, setContent] = useState(null);
  const [baseline, setBaseline] = useState(null);
  const [page, setPage] = useState("home");
  const [rowId, setRowId] = useState(null);
  const [language, setLanguage] = useState("id");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const selectedPage = contentPages[page];
  const activeRow = selectedPage.rows.find((row) => row.id === rowId);
  const heading = useRef(null);
  const dirty = JSON.stringify(content) !== JSON.stringify(baseline);
  const locked = busy || uploading;

  useUnsavedChanges(dirty);

  useEffect(() => {
    document.title = typographyOnly ? "Tipografi — Nayora CMS" : "Konten Website — Nayora CMS";
    let active = true;
    request(endpoint).then((value) => {
      if (!active) return;
      setBaseline(value);
      setContent(value);
    }).catch((failure) => {
      if (!active) return;
      if (failure.status === 401) location.replace("/admin/login");
      else setError(failure.message);
    });
    return () => { active = false; };
  }, [typographyOnly]);

  useEffect(() => {
    if (rowId !== null) heading.current?.focus();
  }, [rowId]);

  function rowLabel(row) {
    return (row.roleKey && content?.text.id[row.roleKey]?.trim()) || row.label;
  }

  function editRow(row) {
    setError("");
    setMessage("");
    setRowId(row.id);
  }

  async function save(event) {
    event.preventDefault();
    if (!dirty || locked) return;
    setMessage("");
    setError("");
    for (const [key, value] of Object.entries(content.settings)) {
      const [, label, , kind] = siteSettings[key];
      if (value.trim() && !validSiteSetting(value.trim(), kind)) {
        for (const [pageKey, { rows }] of Object.entries(contentPages)) {
          const row = rows.find(({ settingKeys }) => settingKeys.includes(key));
          if (!row) continue;
          setPage(pageKey);
          setRowId(row.id);
          break;
        }
        setError(kind === "phone"
          ? "Nomor WhatsApp tidak valid. Gunakan +62 atau awali nomor Indonesia dengan 08."
          : `${label} tidak valid. Masukkan tautan HTTPS atau tautan lokal yang sesuai.`);
        return;
      }
    }

    setBusy(true);
    try {
      const saved = await request(endpoint, "PUT", content);
      setBaseline(saved);
      setContent(saved);
      onSavedTypography(saved.typography);
      setMessage("Perubahan tersimpan dan sudah tampil di website.");
    } catch (failure) {
      if (failure.status === 401) location.replace("/admin/login");
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function setText(key, value) {
    setMessage("");
    setContent((current) => ({
      ...current,
      text: { ...current.text, [language]: { ...current.text[language], [key]: value } },
    }));
  }

  function setSetting(key, value) {
    setMessage("");
    setContent((current) => ({ ...current, settings: { ...current.settings, [key]: value } }));
  }

  async function uploadPhoto(event, key) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setError("");
    setMessage("");
    if (!teamPhotoTypes.includes(file.type) || file.size > maxTeamPhotoBytes || !file.size) {
      setError("Pilih foto JPG, PNG, atau WebP yang ukurannya maksimal 3 MB.");
      return;
    }
    setUploading(true);
    try {
      const { url } = await request("/api/admin/site-images", "POST", file);
      setSetting(key, url);
      setMessage("Foto diunggah. Simpan perubahan untuk menampilkannya di halaman Tim.");
    } catch (failure) {
      if (failure.status === 401) location.replace("/admin/login");
      else setError(failure.message);
    } finally {
      setUploading(false);
    }
  }

  function resetRow(row) {
    if (!confirm(`Kembalikan “${rowLabel(row)}” ke konten bawaan? Ini berlaku untuk kedua bahasa setelah disimpan.`)) return;
    setContent((current) => {
      const text = { id: { ...current.text.id }, en: { ...current.text.en } };
      const settings = { ...current.settings };
      for (const key of row.textKeys) {
        delete text.id[key];
        delete text.en[key];
      }
      for (const key of row.settingKeys) delete settings[key];
      return { ...current, text, settings };
    });
    setMessage("Konten bawaan dipilih. Simpan perubahan untuk menerapkannya.");
  }

  function discardChanges() {
    if (!confirm("Batalkan semua perubahan yang belum disimpan?")) return;
    setContent(baseline);
    setError("");
    setMessage("Perubahan yang belum disimpan dibatalkan.");
  }

  return (
    <div className="cms-page admin-content">
      <header className="admin-page-heading">
        <div>
          {activeRow && <button type="button" className="admin-back-link" disabled={locked} onClick={() => setRowId(null)}>Kembali ke daftar {selectedPage.label}</button>}
          <h1 tabIndex={-1} ref={heading}>{typographyOnly ? "Tipografi" : activeRow ? rowLabel(activeRow) : "Konten website"}</h1>
          <p>{typographyOnly ? "Pilih font dan ukuran untuk seluruh situs atau halaman tertentu."
            : activeRow ? activeRow.description : "Pilih halaman, lalu buka bagian yang ingin diubah."}</p>
        </div>
        {!typographyOnly && (
          <a className="button cms-secondary" href={activeRow?.href ?? selectedPage.href} target="_blank" rel="noopener noreferrer">
            {activeRow ? "Lihat bagian di website" : "Lihat halaman publik"}
          </a>
        )}
      </header>
      {error && <p className="admin-feedback" role="alert">{error}</p>}
      {message && <p className="admin-feedback admin-feedback-success" role="status">{message}</p>}
      {!content && !error && <p role="status">Memuat konten…</p>}
      {content && (
        <form className="cms-form site-editor admin-editor" onSubmit={save} aria-busy={locked}>
          <fieldset disabled={locked}>
            {typographyOnly ? (
              <TypographyEditor
                value={content.typography}
                onChange={(typography) => {
                  setMessage("");
                  setContent((current) => ({ ...current, typography }));
                }}
              />
            ) : activeRow ? (
              <>
                <fieldset className="cms-form-section">
                  <legend>Teks di website</legend>
                  <label className="admin-language-field">Bahasa yang diedit
                    <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                      <option value="id">Indonesia</option>
                      <option value="en">English</option>
                    </select>
                  </label>
                  <p className="cms-hint">Kosongkan kolom untuk memakai teks bawaan. Perubahan bahasa lain tetap tersedia sampai disimpan.</p>
                  {activeRow.fields.map((field) => <TextField field={field} key={field[0]} language={language} value={content.text[language][field[0]]} onChange={setText} />)}
                </fieldset>
                <SettingsFields row={activeRow} settings={content.settings} onChange={setSetting} onUpload={uploadPhoto} uploading={uploading} />
              </>
            ) : (
              <>
                <div className="admin-page-picker" aria-label="Pilih halaman">
                  {Object.entries(contentPages).map(([key, { label }]) => (
                    <button key={key} type="button" aria-pressed={page === key} onClick={() => setPage(key)}>{label}</button>
                  ))}
                </div>
                {page === "blog" && <p className="cms-hint">Untuk menambah, mengubah, atau menghapus postingan, buka <a className="admin-back-link" href="/admin">menu Artikel blog</a>.</p>}
                <table className="admin-article-list admin-content-table">
                  <caption className="sr-only">Daftar bagian {selectedPage.label}</caption>
                  <thead><tr><th scope="col">Bagian website</th><th scope="col">Isi saat ini</th><th scope="col">Tindakan</th></tr></thead>
                  <tbody>
                    {selectedPage.rows.map((row) => {
                      const customized = hasOverrides(content, row);
                      return (
                        <tr key={row.id}>
                          <th scope="row">{rowLabel(row)}<small className="admin-row-description">{row.description}</small></th>
                          <td><span className={customized ? "admin-status is-published" : "admin-status"}>{customized ? "Disesuaikan" : "Bawaan"}</span></td>
                          <td>
                            <div className="admin-row-actions">
                              <button type="button" onClick={() => editRow(row)}>Edit<span className="sr-only"> {rowLabel(row)}</span></button>
                              {customized && <button type="button" onClick={() => resetRow(row)}>Kembalikan bawaan<span className="sr-only"> {rowLabel(row)}</span></button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            )}
            <div className="admin-save-bar">
              <span role="status">{dirty ? "Ada perubahan yang belum disimpan" : "Tidak ada perubahan"}</span>
              <div className="cms-actions">
                {dirty && <button type="button" className="button cms-secondary" onClick={discardChanges}>Batalkan perubahan</button>}
                <button className="button button-primary" disabled={!dirty}>{busy ? "Menyimpan…" : "Simpan perubahan"}</button>
              </div>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
