-- Slice 16: online save (applied 2026-12-11). Additive only: one row per signed-in player.
create table if not exists public.guild_master_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save jsonb not null,
  saved_at timestamptz not null default now()
);
alter table public.guild_master_saves enable row level security;
create policy "read own guild master save" on public.guild_master_saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own guild master save" on public.guild_master_saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own guild master save" on public.guild_master_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
