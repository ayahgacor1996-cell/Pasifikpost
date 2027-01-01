-- KabarPasifik: database berita dan penyimpanan foto
-- Jalankan seluruh SQL ini di Supabase SQL Editor.

create table if not exists public.articles (
  slug text primary key,
  title text not null,
  category text not null default 'Morotai',
  date date not null default current_date,
  author text not null default 'Redaksi KabarPasifik',
  editor text not null default '',
  excerpt text not null default '',
  image text not null default '',
  image_alt text not null default '',
  image_caption text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  keywords text not null default '',
  status text not null default 'Draft' check (status in ('Draft','Terbit')),
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_status_date_idx
  on public.articles (status, date desc);
create index if not exists articles_category_date_idx
  on public.articles (category, date desc);

alter table public.articles enable row level security;
-- Akses dilakukan melalui API server KabarPasifik menggunakan service role.
-- Jangan membuat policy publik untuk tabel articles.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kabarpasifik-images', 'kabarpasifik-images', true, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
