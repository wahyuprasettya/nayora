import React from "react";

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

export function makeSlug(title, posts) {
  const base = title.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 92).replace(/-+$/g, "") || "artikel";
  const reserved = new Set(posts.map((post) => post.slug));
  let slug = base;
  for (let i = 2; reserved.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

export function DraftGenerator({ posts, onDraft }) {
  function generate(event) {
    event.preventDefault();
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
      <fieldset>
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
    </form>
  );
}
