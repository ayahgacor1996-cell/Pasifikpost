# Pengaktifan Panel Redaksi PASIFIKPOST

Panel redaksi tersedia pada `https://pasifikpost.vercel.app/admin/`. Kode panel dan API sudah berada di repositori. Login belum aktif sampai pengaturan OAuth dan Environment Variables berikut diselesaikan.

## 1. Buat GitHub OAuth App

Masuk ke GitHub dengan akun redaksi yang diizinkan, lalu buka:
https://github.com/settings/developers

Pilih **OAuth Apps** → **New OAuth App**, lalu isi:

- Application name: `PASIFIKPOST Panel Redaksi`
- Homepage URL: `https://pasifikpost.vercel.app`
- Authorization callback URL: `https://pasifikpost.vercel.app/api/auth/callback`

Simpan aplikasi. Catat **Client ID** dan buat **Client secret**. Jangan kirim Client secret kepada siapa pun atau memasukkannya ke file website.

## 2. Pasang Environment Variables di Vercel

Buka proyek `pasifikpost` di Vercel → **Settings** → **Environment Variables**. Tambahkan variabel berikut untuk **Production** (disarankan juga Preview bila memang diperlukan):

| Nama | Nilai |
|---|---|
| `GITHUB_OAUTH_CLIENT_ID` | Client ID dari OAuth App |
| `GITHUB_OAUTH_CLIENT_SECRET` | Client secret dari OAuth App |
| `ADMIN_GITHUB_USERNAME` | `ayahgacor1996-cell` |
| `GITHUB_OWNER` | `ayahgacor1996-cell` |
| `GITHUB_REPO` | `Pasifikpost` |
| `GITHUB_BRANCH` | `main` |
| `ADMIN_SESSION_SECRET` | Rahasia acak panjang, minimal 32 karakter |

Buat `ADMIN_SESSION_SECRET` sendiri dengan password manager atau pembuat nilai acak yang tepercaya. Jangan gunakan kata sandi akun, Client secret, atau nilai yang mudah ditebak. Jangan kirim nilai rahasia melalui chat.

Akun GitHub yang diizinkan harus memiliki izin menulis ke repositori PASIFIKPOST.

## 3. Deploy ulang dan uji

Setelah semua variabel tersimpan, jalankan **Redeploy** deployment Production terbaru di Vercel. Buka `https://pasifikpost.vercel.app/admin/`, pilih **Masuk dengan GitHub**, lalu masuk menggunakan akun `ayahgacor1996-cell`.

Uji dengan menyimpan satu berita sebagai Draft terlebih dahulu. Pastikan Draft tidak tampil di halaman publik. Setelah pemeriksaan redaksi, ubah status menjadi Terbit dan pastikan artikel tampil di halaman berita.

## Catatan keamanan

- Jangan pernah menaruh Client secret atau token GitHub di HTML, JavaScript publik, atau artikel.
- Sesi admin memakai cookie HttpOnly, terenkripsi, dan berakhir setelah 8 jam.
- Hanya username GitHub yang cocok dengan `ADMIN_GITHUB_USERNAME` yang dapat masuk.
- Panel menulis ke repositori publik karena repositori PASIFIKPOST saat ini bersifat publik. Jangan masukkan data rahasia atau data pribadi sensitif ke dalam artikel.
