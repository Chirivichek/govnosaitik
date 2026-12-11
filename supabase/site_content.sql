-- ============================================================
-- Supabase: таблица контента сайта + RLS-политики
-- Выполните этот скрипт в Supabase Dashboard → SQL Editor.
-- ============================================================

create table if not exists public.site_content (
  id bigint primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

-- Публичное чтение: сайт-визитка доступен всем.
drop policy if exists "site_content_public_read" on public.site_content;
create policy "site_content_public_read"
  on public.site_content
  for select
  using (true);

-- Запись только авторизованным администраторам.
-- ЗАМЕНИТЕ email ниже на реальные адреса админов (можно несколько).
drop policy if exists "site_content_admin_insert" on public.site_content;
create policy "site_content_admin_insert"
  on public.site_content
  for insert
  to authenticated
  with check (
    (auth.jwt() ->> 'email') in ('uuu227529@gmail.com')
  );

drop policy if exists "site_content_admin_update" on public.site_content;
create policy "site_content_admin_update"
  on public.site_content
  for update
  to authenticated
  using (
    (auth.jwt() ->> 'email') in ('uuu227529@gmail.com')
  )
  with check (
    (auth.jwt() ->> 'email') in ('uuu227529@gmail.com')
  );

-- Автообновление updated_at при изменении строки.
create or replace function public.set_site_content_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists site_content_set_updated_at on public.site_content;
create trigger site_content_set_updated_at
  before update on public.site_content
  for each row
  execute function public.set_site_content_updated_at();

-- Начальная пустая запись id = 1 (если ещё нет).
-- Пока data = '{}', сайт использует fallback из vtuberConfig.ts.
insert into public.site_content (id, data)
values (1, '{}'::jsonb)
on conflict (id) do nothing;

-- ============================================================
-- Storage: публичный бакет artworks для галереи и баннеров донатов
-- ============================================================

insert into storage.buckets (id, name, public)
values ('artworks', 'artworks', true)
on conflict (id) do update set public = excluded.public;

-- Публичное чтение картинок галереи и баннеров донатов.
drop policy if exists "artworks_public_read" on storage.objects;
create policy "artworks_public_read"
  on storage.objects
  for select
  using (bucket_id = 'artworks');

-- Загрузка новых артов только авторизованным администраторам.
drop policy if exists "artworks_admin_insert" on storage.objects;
create policy "artworks_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'artworks'
    and (auth.jwt() ->> 'email') in ('uuu227529@gmail.com')
  );

-- Обновление файлов (если понадобится замена изображения).
drop policy if exists "artworks_admin_update" on storage.objects;
create policy "artworks_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'artworks'
    and (auth.jwt() ->> 'email') in ('uuu227529@gmail.com')
  )
  with check (
    bucket_id = 'artworks'
    and (auth.jwt() ->> 'email') in ('uuu227529@gmail.com')
  );

-- Удаление артов из Storage.
drop policy if exists "artworks_admin_delete" on storage.objects;
create policy "artworks_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'artworks'
    and (auth.jwt() ->> 'email') in ('uuu227529@gmail.com')
  );
