# Menyiapkan penyimpanan Supabase CERNA

## 1. Buat proyek
1. Buat proyek baru di Supabase.
2. Pilih region terdekat yang tersedia, utamakan Singapore bila tersedia untuk akses dari Indonesia.
3. Simpan password database di tempat aman; jangan kirim ke chat.

## 2. Buat tabel dan bucket
1. Buka SQL Editor pada proyek Supabase.
2. Buka file `supabase/schema.sql` di repositori ini.
3. Salin seluruh SQL dan jalankan.
4. Pastikan tabel `public.articles` dan bucket `kabarpasifik-images` sudah terbentuk. Nama bucket lama sengaja dipertahankan sebagai ID teknis agar URL foto dan migrasi yang sudah ada tetap kompatibel; nama tersebut bukan merek publik CERNA.

## 3. Tambahkan Environment Variables di Vercel
Di Project Settings → Environment Variables, tambahkan untuk Production (dan Preview bila diperlukan):
- `SUPABASE_URL`: Project URL dari Supabase → Project Settings → API.
- `SUPABASE_SERVICE_ROLE_KEY`: service_role secret dari Supabase → Project Settings → API Keys.
- `SITE_URL`: alamat utama CERNA dengan HTTPS setelah domain resmi terhubung, misalnya `https://domain-anda`; gunakan domain yang benar-benar sudah dimiliki dan aktif.

PENTING: `SUPABASE_SERVICE_ROLE_KEY` adalah rahasia server. Jangan memakai `anon` key, jangan menaruhnya di HTML/browser, dan jangan pernah membagikannya melalui chat atau GitHub.

Setelah menyimpan variabel, lakukan redeploy agar API dapat membacanya.

## 4. Pindahkan konten lama
1. Pastikan PR integrasi Supabase sudah digabung dan deployment Vercel berhasil.
2. Masuk ke `/admin/`.
3. Klik **Pindahkan Berita Lama** dan konfirmasi.
4. Sistem menyalin artikel Markdown dari GitHub ke Supabase serta mencoba memindahkan foto yang berada di `public/uploads` ke bucket Supabase.
5. Migrasi aman dijalankan ulang: data artikel diperbarui berdasarkan slug, tidak menghapus berkas lama.

## 5. Verifikasi
- Panel redaksi menampilkan seluruh berita dan draf.
- Simpan satu draf uji, muat ulang panel, pastikan masih ada.
- Unggah foto uji, pastikan URL foto mengarah ke Supabase.
- Terbitkan berita uji dan periksa halaman publik.
- Pastikan draf tidak muncul di endpoint publik.

## Cara kerja setelah aktif
Jika kedua environment variables Supabase tersedia, panel menyimpan berita ke database dan foto ke Supabase Storage. Jika belum tersedia, aplikasi tetap memakai jalur GitHub lama. Jangan hapus folder `content/berita` atau `public/uploads` sebelum migrasi dan verifikasi selesai.
