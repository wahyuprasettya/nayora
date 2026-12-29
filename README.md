# Nayora Tech

React dengan JavaScript, Vite, dan SQLite bawaan Node.js. Gunakan Node.js 22.13+ pada seri 22, atau versi Node.js LTS yang lebih baru.

## Menjalankan lokal

1. Jalankan `npm ci`.
2. Buat file lokal `.env` dan isi `CMS_PASSWORD` dengan kata sandi unik yang panjangnya 16–256 karakter. Secara default, nama penggunanya `admin`. Isi `CMS_USERNAME` jika ingin memakai nama lain. Simpan kata sandi di pengelola kata sandi.
3. Jalankan `npm run dev` dan buka `http://localhost:5173/admin/login`. Setelah masuk, buat artikel di `/admin`. Pilih status **Terbit** lalu klik **Terbitkan artikel** agar artikel muncul di `/blog`.

Untuk menguji hasil build secara lokal, jalankan `npm run build` lalu `npm run preview`, dan buka `http://localhost:4173/admin`. Server statis seperti Live Server tidak menjalankan API SQLite.

Isi artikel menggunakan teks biasa. Beri satu baris kosong di antara paragraf. Slug menentukan URL artikel. Mengubah slug artikel terbit juga mengubah URL-nya.

Untuk mengubah halaman publik, buka **Konten website** dari CMS atau kunjungi `/admin?tab=site`. Pilih halaman, bagian jika tersedia, dan bahasa. Untuk header dan footer, pilih **Komponen global**. Teks Indonesia dan Inggris disimpan terpisah. Tautan dan URL media berlaku untuk kedua bahasa. Bidang kosong memakai konten bawaan. Perubahan tampil setelah disimpan dan halaman publik dimuat ulang. Gambar dan video pengganti memakai URL HTTPS yang dapat dibuka publik.

Di menu **Tipografi**, atur font dan ukuran judul, isi, serta label. Pengaturan global berlaku pada semua halaman. Pilih cakupan Beranda, Tim, Blog, atau Admin untuk menimpa pilihan global di halaman tersebut. Pratinjau berubah sebelum disimpan.

## Membuat artikel dari JSON

Di **Artikel blog**, klik **Buat dari JSON** atau buka `/admin?tab=generator&mode=json`. Tempel satu objek JSON atau pilih file `.json` maksimal 10 MB. Klik **Buat draf dari JSON**, periksa artikel di editor, lalu pilih **Simpan draf** atau ubah status untuk menerbitkannya.

```json
{
  "title": "Cara menyiapkan katalog produk",
  "body": [
    "Gunakan foto terang dan tulis nama produk dengan jelas.",
    "Cantumkan ukuran dan harga di bawah foto. Tambahkan tautan pemesanan."
  ]
}
```

- `title` (maksimal 140 karakter) dan `body` (maksimal 25.000 karakter) wajib diisi. Gunakan teks biasa dengan pemisah `\n\n` atau daftar paragraf seperti contoh.
- Jika tidak disertakan, `excerpt` diambil dari paragraf pertama hingga 320 karakter dan `slug` dibuat dari judul. Jika judul menghasilkan slug yang sudah ada, generator menambahkan angka. Slug yang diisi sendiri harus unik.
- Untuk sampul, sertakan `cover_url`, `cover_alt`, `cover_credit`, dan `cover_source` sesuai kebutuhan. Gunakan HTTPS untuk tautan eksternal.
- Generator mengabaikan `id` dan `published`. Artikel selalu dibuka sebagai draf baru. Data baru tersimpan setelah dikonfirmasi di editor.

Untuk impor sekaligus, gunakan daftar berisi 1–100 artikel seperti berikut.

```json
[
  { "title": "Katalog produk", "body": "Pilih foto yang terang." },
  { "title": "Harga produk", "body": "Hitung biaya produksi terlebih dahulu." }
]
```

Klik **Periksa daftar artikel**, lalu **Simpan semua sebagai draf** atau **Terbitkan semua**. Server melewati artikel jika slug, judul, atau isi sudah digunakan oleh draf, artikel terbit, atau artikel sebelumnya yang diterima dalam daftar. Perbandingan judul dan isi mengabaikan kapitalisasi dan perbedaan spasi. Nomor artikel yang dilewati mengikuti urutan dalam JSON. Impor ulang tidak mengubah status artikel lama. Pemeriksaan yang sama berlaku saat menyimpan satu artikel di CMS.

## Menjalankan di produksi

1. Jalankan `npm ci` dan `npm run build`.
2. Set `CMS_PASSWORD`, `CMS_USERNAME` (opsional), dan `SITE_ORIGIN` melalui environment server atau `.env`. Gunakan origin publik lengkap seperti `https://domain-anda.id` tanpa garis miring di akhir.
3. Jalankan `npm start` di balik reverse proxy HTTPS pada host yang sama. Proses Node mendengarkan pada `127.0.0.1:4173` secara default. Arahkan semua rute dan API ke proses tersebut. Atur `PORT` bila perlu.
4. Persiapkan penyimpanan persisten untuk `data/` dan cadangkan SQLite secara konsisten, misalnya dengan fasilitas backup SQLite. Jalankan satu instance aplikasi untuk database dan sesi lokal ini.

File database berada di `data/blog.sqlite`. Sesi admin disimpan di memori dan berakhir saat server dimulai ulang. Untuk menambahkan lima artikel contoh beserta sampulnya ke database lokal, jalankan `npm run seed:blog`. Perintah ini menerbitkan contoh dan melewati slug yang sudah ada.
