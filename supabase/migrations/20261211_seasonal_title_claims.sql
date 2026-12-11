-- Slice 20: seasonal titles. Seasons last 3 months (Samuel's pick, option 2) and only the first 1,000 players
-- can claim each seasonal title. Titles can be earned offline, but are claimed online through claim_seasonal_title().
-- Additive only: a new table and two functions.

create table if not exists public.guild_master_season_claims (
  season_id text not null,
  title_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (season_id, title_id, user_id)
);

alter table public.guild_master_season_claims enable row level security;

-- Players can see their own claims. Claims are only written by claim_seasonal_title().
create policy "read own season claims" on public.guild_master_season_claims
  for select to authenticated using ((select auth.uid()) = user_id);

-- The current season id, e.g. 2026-S4 for October to December (UTC).
create or replace function public.guild_master_current_season()
returns text language sql stable set search_path = ''
as $$ select to_char(now() at time zone 'utc', 'YYYY') || '-S' || ceil(extract(month from now() at time zone 'utc') / 3.0)::int $$;

-- How many claims are left for each title this season (players see the chances left).
create or replace function public.seasonal_title_counts(p_season text)
returns table (title_id text, claimed bigint)
language sql stable security definer set search_path = ''
as $$ select c.title_id, count(*) from public.guild_master_season_claims c where c.season_id = p_season group by c.title_id $$;

-- Claim a title: 'claimed', 'already', 'full', 'ended', 'unknown' or 'signin'. Returns the claims left after this one too.
create or replace function public.claim_seasonal_title(p_season text, p_title text)
returns table (result text, remaining int)
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  used int;
  cap constant int := 1000;
begin
  if uid is null then return query select 'signin'::text, null::int; return; end if;
  if p_season is distinct from public.guild_master_current_season() then return query select 'ended'::text, null::int; return; end if;
  -- the seasonal titles the game has (keep in step with SEASONAL_TITLES in src/game/content.ts)
  if not (p_title = any (array['season-slayer', 'season-tamer', 'season-climber'])) then return query select 'unknown'::text, null::int; return; end if;
  perform pg_advisory_xact_lock(hashtext(p_season || '/' || p_title));
  select count(*) into used from public.guild_master_season_claims where season_id = p_season and title_id = p_title;
  if exists (select 1 from public.guild_master_season_claims where season_id = p_season and title_id = p_title and user_id = uid) then
    return query select 'already'::text, greatest(cap - used, 0); return;
  end if;
  if used >= cap then return query select 'full'::text, 0; return; end if;
  insert into public.guild_master_season_claims (season_id, title_id, user_id) values (p_season, p_title, uid);
  return query select 'claimed'::text, cap - used - 1;
end;
$$;

revoke all on function public.claim_seasonal_title(text, text) from public, anon;
grant execute on function public.claim_seasonal_title(text, text) to authenticated;
revoke all on function public.seasonal_title_counts(text) from public;
revoke execute on function public.seasonal_title_counts(text) from anon;
grant execute on function public.seasonal_title_counts(text) to authenticated;
-- Both functions are SECURITY DEFINER on purpose: a claim must count every player's claims and insert past row level security,
-- and the counts only expose how many players claimed each title, never who.
