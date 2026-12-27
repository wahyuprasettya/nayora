import { productHeadingKey, siteSettings, teamProfiles, textGroups } from "./site-content.js";

function row(id, label, description, href, fields, settingKeys = [], extra = {}) {
  return { id, label, description, href, fields, textKeys: fields.map(([key]) => key), settingKeys, ...extra };
}

function group(id, label, description, href, labels) {
  const fields = textGroups[id].map((key, index) => [key, labels[index] ?? key]);
  const settingKeys = Object.keys(siteSettings).filter((key) => siteSettings[key][0] === id);
  return row(id, label, description, href, fields, settingKeys);
}

const productRows = [
  row("product-intro", "Produk · Pembuka", "Judul utama dan pengantar di atas kedua kartu produk.", "/#product", [
    [productHeadingKey, "Judul bagian Produk", "Judul besar yang tampil sekali, di atas kedua kartu.", 140],
    ["Lihat contoh website yang dibuat Nayora dan temukan prompt siap pakai untuk membuat konten bisnis.", "Pengantar bagian"],
  ]),
  row("product-website", "Produk · Kartu website", "Proyek website, contoh domain, dan tombol menuju website.", "/#product-website", [
    ["Master Tesis Indonesia", "Judul kartu website", "Gunakan nama website atau proyek yang ditampilkan.", 140],
    ["Jasa pembuatan website", "Kategori layanan", "Label kecil di atas judul kartu."],
    ["Website yang memperkenalkan layanan Master Tesis Indonesia dan memudahkan pengunjung menghubungi tim mereka.", "Deskripsi proyek"],
    ["Contoh website buatan Nayora", "Label contoh website"],
    ["mastertesisindonesia.com", "Domain yang ditampilkan", "Teks yang terlihat di kartu. Alamat tujuan tombol diatur di bagian Tautan dan media."],
    ["Kunjungi website", "Teks tombol website"],
  ], ["webProject"]),
  row("product-prompts", "Produk · Kartu koleksi prompt", "Nama koleksi, contoh prompt, dan tombol menuju koleksi.", "/#product-prompts", [
    ["Koleksi Prompt Nayora", "Judul kartu koleksi prompt", "Gunakan nama koleksi yang ingin ditampilkan.", 140],
    ["Instruksi yang bisa langsung dipakai dan disesuaikan dengan produk, pelanggan, dan gaya bahasa bisnis Anda.", "Deskripsi koleksi"],
    ["Contoh prompt", "Label contoh prompt"],
    ["Buat tiga ide konten Instagram untuk kedai kopi lokal. Untuk tiap ide, sertakan konsep foto dan satu kalimat pembuka.", "Isi contoh prompt"],
    ["Lihat koleksi prompt", "Teks tombol koleksi"],
  ], ["promptProduct"]),
];

const leadership = row("leadership", "CEO & Pemilik", "Nama, role, dan judul pada profil paling atas.", "/teams#teams-owner-title", [
  ["Nama pemilik", "Nama", "Huruf pertama nama ini dipakai untuk avatar."],
  ["Kepemimpinan", "Role", "Label kecil di atas nama."],
  ["CEO & Pemilik Nayora Tech", "Jabatan atau judul profil", "Tampil di bawah nama, atau menjadi judul profil jika Nama belum diisi."],
], [], { roleKey: "Kepemimpinan" });

const profiles = teamProfiles.map(({ name, role, photoKey }) =>
  row(photoKey, role, "Nama, role, dan foto pada satu kartu anggota tim.", `/teams#${photoKey}`, [
    [name, "Nama"],
    [role, "Role"],
  ], [photoKey], { roleKey: role, photoKey })
);

export const contentPages = {
  home: {
    label: "Beranda", href: "/",
    rows: [
      group("Hero", "Pembuka Beranda", "Judul utama, deskripsi, tombol, dan latar video.", "/#beranda", [
        "Label di atas judul", "Awal judul utama", "Akhir judul yang ditebalkan", "Deskripsi pembuka", "Teks tombol utama", "Teks tombol produk",
      ]),
      group("Layanan", "Layanan", "Pengantar layanan dan rincian dua layanan Nayora.", "/#layanan", [
        "Label bagian", "Awal judul bagian", "Lanjutan judul yang diberi aksen", "Deskripsi pengantar",
        "Judul layanan website", "Deskripsi layanan website", "Teks tombol konsultasi website",
        "Judul layanan prompt dan AI", "Deskripsi layanan prompt dan AI", "Teks tombol layanan prompt",
        "Kategori layanan website", "Kategori layanan prompt dan AI",
      ]),
      group("Tentang", "Tentang Nayora", "Identitas, pengantar, dan tiga prinsip kerja.", "/#tentang", [
        "Deskripsi gambar identitas", "Label bagian", "Judul Tentang", "Deskripsi Tentang",
        "Prinsip pertama: judul", "Prinsip pertama: deskripsi", "Prinsip kedua: judul",
        "Prinsip kedua: deskripsi", "Prinsip ketiga: judul", "Prinsip ketiga: deskripsi",
      ]),
      ...productRows,
      group("Testimoni", "Testimoni", "Judul dan isi tiga kartu yang dapat digeser.", "/#testimoni", [
        "Judul bagian Testimoni", "Pengantar testimoni", "Kartu pertama: kutipan", "Kartu pertama: peran klien",
        "Kartu kedua: kutipan", "Kartu kedua: peran klien", "Kartu ketiga: kutipan", "Kartu ketiga: peran klien",
      ]),
      group("Kontak", "Kontak", "Alamat, peta, nomor WhatsApp, dan tombol kontak.", "/#kontak", [
        "Label bagian", "Awal judul Kontak", "Lanjutan judul yang diberi aksen", "Deskripsi kontak", "Teks tombol kontak umum",
        "Label alamat perusahaan", "Teks tautan peta", "Teks tombol WhatsApp",
      ]),
    ],
  },
  teams: {
    label: "Tim", href: "/teams",
    rows: [
      row("teams-intro", "Pembuka halaman Tim", "Judul dan deskripsi di bagian teratas.", "/teams", [
        ["Tim Nayora", "Judul halaman Tim"],
        ["Desain, pengembangan web, dan konten untuk bisnis yang ingin tumbuh secara digital.", "Deskripsi pembuka"],
      ]),
      row("teams-directory", "Daftar anggota tim", "Judul di atas profil dan catatan di bawahnya.", "/teams#teams-directory-title", [
        ["Tim proyek", "Judul daftar anggota"],
        ["Nama anggota tim selain CEO bersifat ilustratif.", "Catatan di bawah daftar anggota"],
      ]),
      leadership,
      ...profiles,
      row("teams-roles", "Peran dalam proyek", "Pengantar dan penjelasan tiga kelompok pekerjaan.", "/teams#teams-roles", [
        ["Peran dalam proyek", "Judul bagian"],
        ["Contoh pembagian peran untuk proyek website dan konten.", "Deskripsi bagian"],
        ["Desain & strategi", "Judul peran pertama"],
        ["Merancang struktur, tampilan, dan pesan website agar pelanggan cepat memahami penawaran bisnis Anda.", "Deskripsi peran pertama"],
        ["Pengembangan web", "Judul peran kedua"],
        ["Menerjemahkan desain menjadi website yang mudah dipakai di HP, tablet, dan komputer.", "Deskripsi peran kedua"],
        ["Konten & alur kerja AI", "Judul peran ketiga"],
        ["Menyusun prompt dan alur kerja yang membantu tim kecil membuat konten sehari-hari.", "Deskripsi peran ketiga"],
      ]),
      row("teams-contact", "Ajakan kontak", "Judul di dekat tombol kontak. Tautannya dikelola di Beranda → Kontak.", "/teams#teams-contact", [
        ["Punya proyek untuk didiskusikan?", "Judul ajakan kontak"],
      ]),
    ],
  },
  blog: {
    label: "Blog", href: "/blog",
    rows: [group("Blog", "Pembuka Blog", "Judul, deskripsi, dan pesan saat daftar artikel kosong.", "/blog", [
      "Judul halaman Blog", "Deskripsi Blog", "Pesan saat belum ada artikel",
    ])],
  },
  shared: {
    label: "Header & footer", href: "/",
    rows: [
      group("Navigasi", "Header dan navigasi", "Logo dan label menu. Logo dan sebagian label juga dipakai di footer.", "/", [
        "Label menu Tim", "Label aksesibilitas tautan beranda", "Label menu Layanan", "Label menu Tentang",
        "Label menu Produk", "Teks tombol Mulai proyek", "Nama merek", "Akhiran nama merek", "Label menu Blog",
      ]),
      group("Footer", "Footer", "Tagline dan tautan Instagram di bagian bawah situs.", "/#footer", [
        "Label aksesibilitas tautan kembali ke atas", "Tagline: kata pertama", "Tagline: kata kedua", "Tagline: kata ketiga",
      ]),
    ],
  },
};
