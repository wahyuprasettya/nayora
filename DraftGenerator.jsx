import React, { useRef, useState } from "react";
import { draftFromJson, makeSlug } from "./post.js";

const formats = {
  guide: {
    label: "Panduan",
    title: (topic) => `Panduan praktis: ${topic}`,
    sections: [
      ["Apa yang perlu disiapkan?", "Sebutkan alat, waktu, atau informasi yang diperlukan."],
      ["Langkah demi langkah", "Tulis setiap langkah sesuai urutan dan sertakan contoh."],
      ["Cara memeriksa hasil", "Jelaskan cara pembaca mengetahui bahwa langkahnya berhasil."],
    ],
  },
  checklist: {
    label: "Checklist",
    title: (topic) => `Checklist: ${topic}`,
    sections: [
      ["Sebelum mulai", "Buat daftar persiapan yang bisa diperiksa pembaca."],
      ["Saat mengerjakan", "Tuliskan hal-hal penting yang perlu dicek."],
      ["Sebelum selesai", "Tutup dengan daftar pemeriksaan akhir."],
    ],
  },
  faq: {
    label: "Tanya jawab",
    title: (topic) => `Tanya jawab: ${topic}`,
    sections: [
      ["Apa yang dimaksud?", "Jawab dengan istilah yang dikenal pembaca."],
      ["Kapan ini dibutuhkan?", "Sertakan situasi yang relevan dengan pembaca."],
      ["Bagaimana cara memulai?", "Beri langkah awal yang bisa langsung dicoba."],
    ],
  },
};

const example = JSON.stringify({
  title: "Cara menyiapkan katalog produk",
  excerpt: "Tiga hal yang membantu pelanggan memilih produk.",
  body: [
    "Gunakan foto terang dan tulis nama produk dengan jelas.",
    "Cantumkan ukuran dan harga di bawah foto. Tambahkan tautan pemesanan.",
  ],
}, null, 2);

export function DraftGenerator({ posts, onDraft, busy, onImport, jsonMode, setJsonMode, jsonSource, setJsonSource }) {
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [batch, setBatch] = useState(null);
  const fileInput = useRef(null);

  function updateSource(value) {
    setBatch(null);
    setJsonSource(value);
    setError("");
  }

  async function loadFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran file JSON maksimal 10 MB.");
      return;
    }
    setReading(true);
    try {
      updateSource(await file.text());
    } catch {
      setError("File tidak bisa dibaca. Coba tempel isi JSON ke kolom artikel.");
    } finally {
      setReading(false);
    }
  }

  function generate(event) {
    event.preventDefault();
    if (jsonMode) {
      try {
        const result = draftFromJson(jsonSource, posts);
        if (Array.isArray(result)) setBatch(result);
        else onDraft(result);
      } catch (failure) {
        setError(failure.message);
      }
      return;
    }
    const { topic, audience, format } = Object.fromEntries(new FormData(event.currentTarget));
    const subject = topic.trim();
    if (!subject) {
      event.currentTarget.elements.topic.reportValidity();
      return;
    }
    const template = formats[format];
    const readers = audience.trim() || "pemilik UMKM";
    const title = template.title(subject);
    const excerpt = `${template.label} tentang ${subject} untuk ${readers}.`;
    const sections = template.sections.map(([heading, instruction]) => `${heading}\n[Tulis: ${instruction}]`);
    onDraft({
      title,
      slug: makeSlug(title, posts),
      excerpt,
      body: [`[Tulis: Buka dengan masalah yang dihadapi ${readers} terkait ${subject}.]`, ...sections].join("\n\n"),
      published: false,
    });
  }

  return (
    <form className="cms-form admin-editor admin-generator" onSubmit={generate}>
      <div className="admin-page-picker" role="group" aria-label="Sumber draf">
        <button type="button" aria-pressed={!jsonMode} disabled={reading || busy} onClick={() => setJsonMode(false)}>Kerangka</button>
        <button type="button" aria-pressed={jsonMode} onClick={() => setJsonMode(true)}>JSON</button>
      </div>
      <fieldset hidden={jsonMode} disabled={jsonMode}>
        <legend>Siapkan kerangka artikel</legend>
        <label>Topik artikel<input name="topic" required pattern=".*\S.*" maxLength={100} placeholder="Misalnya, menyiapkan website UMKM" /></label>
        <label>Pembaca yang dituju<input name="audience" maxLength={100} placeholder="Misalnya, pemilik toko online" /></label>
        <label>Format artikel
          <select name="format">
            {Object.entries(formats).map(([key, format]) => <option key={key} value={key}>{format.label}</option>)}
          </select>
        </label>
        <button className="button button-primary">Buat kerangka</button>
      </fieldset>
      <fieldset hidden={!jsonMode} disabled={!jsonMode || reading || busy}>
        <legend>Buat artikel dari JSON</legend>
        <div className="cms-actions admin-json-actions">
          <input ref={fileInput} hidden type="file" accept=".json,application/json" onChange={loadFile} />
          <button type="button" className="button cms-secondary" onClick={() => fileInput.current.click()}>Pilih file JSON</button>
          <span className="cms-hint">Maksimal 10 MB</span>
          {!jsonSource && <button type="button" className="admin-back-link" onClick={() => updateSource(example)}>Gunakan contoh</button>}
        </div>
        <label>Tempel atau edit JSON artikel
          <textarea className="admin-json-input" rows={12} spellCheck={false} required
            value={jsonSource} placeholder={example} onChange={(event) => updateSource(event.target.value)}
            aria-describedby="json-hint" />
        </label>
        <p className="cms-hint" id="json-hint">
          Gunakan satu objek untuk membuka editor atau daftar JSON berisi 1–100 artikel untuk impor sekaligus.{" "}
          Isi <code>title</code> dan <code>body</code> (teks atau daftar paragraf).
          Jika tidak disertakan, <code>slug</code> dibuat dari judul dan <code>excerpt</code> dari paragraf pertama.
        </p>
        {error && <p className="admin-feedback" role="alert">{error}</p>}
        {batch && jsonSource ? (
          <div>
            <strong>{batch.length} artikel dalam daftar</strong>
            <ol>{batch.map((article, index) => <li key={index}>{article.title}</li>)}</ol>
            <p>Artikel dengan slug, judul, atau isi yang sama akan dilewati. Nomor artikel yang dilewati akan muncul setelah impor.</p>
            <div className="cms-actions">
              <button type="button" className="button button-primary" onClick={() => onImport(batch, false)}>Simpan semua sebagai draf</button>
              <button type="button" className="button cms-secondary" onClick={() => onImport(batch, true)}>Terbitkan semua</button>
            </div>
          </div>
        ) : (
          <button className="button button-primary">{reading ? "Membaca file…" : jsonSource.trimStart().startsWith("[") ? "Periksa daftar artikel" : "Buat draf dari JSON"}</button>
        )}
      </fieldset>
    </form>
  );
}
