# Menyiapkan penyimpanan Supabase CERNA

## 1. Buat proyek
1. Buat proyek baru di Supabase.
2. Pilih region terdekat yang tersedia, utamakan Singapore bila tersedia untuk akses dari Indonesia.
3. Simpan password database di tempat aman; jangan kirim ke chat.

## 2. Buat tabel dan bucket
1. Buka SQL Editor pada proyek Supabase.
2. Buka file `supabase/schema.sql` di repositori ini.
3. Salin seluruh SQL dan jalankan.
4. Pastikan tabel `public.articles` dan bucket `cerna-images` sudah terbentuk.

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
4. Sistem menyalin artikel Markdown lama dari GitHub ke Supabase serta mencoba memindahkan foto yang berada di `public/uploads` ke bucket Supabase.
5. Migrasi aman dijalankan ulang: data artikel diperbarui berdasarkan slug, tidak menghapus berkas sumber.

Catatan: akses GitHub pada tahap ini hanya untuk membaca dan memindahkan konten lama. Setelah migrasi, operasi tulis berita, Draft, dan foto tidak menggunakan GitHub.

## 5. Verifikasi sebelum publikasi
- Panel redaksi menampilkan seluruh berita dan draf hasil migrasi.
- Simpan satu draf uji, muat ulang panel, pastikan masih ada.
- Pastikan Draft tidak muncul pada endpoint publik.
- Unggah foto uji, pastikan URL foto mengarah ke Supabase Storage.
- Terbitkan berita uji dan periksa halaman publik.

## Cara kerja setelah aktif
Supabase menjadi satu-satunya tempat penyimpanan berita, Draft, dan foto. Jika Supabase belum dikonfigurasi atau sedang tidak tersedia, panel akan menampilkan pesan kegagalan dan tidak akan menyimpan konten ke repositori GitHub publik. Endpoint publik juga tidak mengambil berita dari GitHub sebagai cadangan.
