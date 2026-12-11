-- Slice 28: seasonal title claims need believable progress. Additive only: one new table, one trigger,
-- and a new version of claim_seasonal_title() that checks the player's online save before a claim counts.
-- This is a believability check, not full anti-cheat: it stops claims with no progress behind them and
-- progress that grew faster than the game allows.

create table if not exists public.guild_master_season_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  season_id text not null,
  kills int not null default 0,
  tames int not null default 0,
  quests int not null default 0,
  seen_at timestamptz not null default now(),
  flagged boolean not null default false,
  flag_reason text,
  primary key (user_id, season_id)
);
alter table public.guild_master_season_progress enable row level security;
create policy "read own season progress" on public.guild_master_season_progress
  for select to authenticated using ((select auth.uid()) = user_id);

-- Start of a season id like 2026-S4 (UTC).
create or replace function public.guild_master_season_start(p_season text)
returns timestamptz language sql immutable set search_path = ''
as $$ select make_timestamptz(split_part(p_season, '-S', 1)::int, (split_part(p_season, '-S', 2)::int - 1) * 3 + 1, 1, 0, 0, 0, 'UTC') $$;

-- Every online save records this season's counters. Growth faster than the game allows flags the season.
-- Limits (generous): 1 kill a second, 1 tame every 10 seconds, 1 rank quest every 30 seconds, plus a little slack.
create or replace function public.guild_master_track_season()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  sid text := new.save -> 'season' ->> 'id';
  k int := coalesce((new.save -> 'season' ->> 'kills')::int, 0);
  t int := coalesce((new.save -> 'season' ->> 'tames')::int, 0);
  q int := coalesce((new.save -> 'season' ->> 'quests')::int, 0);
  prev public.guild_master_season_progress;
  since timestamptz;
  secs double precision;
  why text := null;
begin
  if sid is null or sid is distinct from public.guild_master_current_season() then return new; end if;
  select * into prev from public.guild_master_season_progress where user_id = new.user_id and season_id = sid;
  since := coalesce(prev.seen_at, public.guild_master_season_start(sid));
  secs := greatest(extract(epoch from (now() - since)), 0);
  if k - coalesce(prev.kills, 0) > secs * 1 + 20 then why := 'kills grew too fast';
  elsif t - coalesce(prev.tames, 0) > secs / 10 + 2 then why := 'tames grew too fast';
  elsif q - coalesce(prev.quests, 0) > secs / 30 + 2 then why := 'quests grew too fast';
  end if;
  insert into public.guild_master_season_progress as p (user_id, season_id, kills, tames, quests, seen_at, flagged, flag_reason)
  values (new.user_id, sid, k, t, q, now(), why is not null, why)
  on conflict (user_id, season_id) do update set
    kills = greatest(p.kills, excluded.kills), tames = greatest(p.tames, excluded.tames), quests = greatest(p.quests, excluded.quests),
    seen_at = now(), flagged = p.flagged or excluded.flagged, flag_reason = coalesce(p.flag_reason, excluded.flag_reason);
  return new;
end;
$$;
revoke all on function public.guild_master_track_season() from public, anon, authenticated;

drop trigger if exists guild_master_track_season on public.guild_master_saves;
create trigger guild_master_track_season after insert or update on public.guild_master_saves
  for each row execute function public.guild_master_track_season();

-- Claim a title. New answers: 'nosave' (no online save yet), 'notyet' (the online save does not show the goal met
-- or the character is too new for it) and 'flagged' (this season's progress grew faster than the game allows).
create or replace function public.claim_seasonal_title(p_season text, p_title text)
returns table (result text, remaining int)
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  used int;
  cap constant int := 1000;
  sv jsonb;
  prog public.guild_master_season_progress;
  lvl int;
begin
  if uid is null then return query select 'signin'::text, null::int; return; end if;
  if p_season is distinct from public.guild_master_current_season() then return query select 'ended'::text, null::int; return; end if;
  -- the seasonal titles the game has (keep in step with SEASONAL_TITLES in src/game/content.ts)
  if not (p_title = any (array['season-slayer', 'season-tamer', 'season-climber'])) then return query select 'unknown'::text, null::int; return; end if;
  if exists (select 1 from public.guild_master_season_claims where season_id = p_season and title_id = p_title and user_id = uid) then
    select count(*) into used from public.guild_master_season_claims where season_id = p_season and title_id = p_title;
    return query select 'already'::text, greatest(cap - used, 0); return;
  end if;

  -- believable progress, read from the player's own online save and this season's tracked counters
  select save into sv from public.guild_master_saves where user_id = uid;
  if sv is null then return query select 'nosave'::text, null::int; return; end if;
  select * into prog from public.guild_master_season_progress where user_id = uid and season_id = p_season;
  if prog.flagged then return query select 'flagged'::text, null::int; return; end if;
  lvl := coalesce((sv -> 'player' ->> 'level')::int, 1);
  if (sv -> 'season' ->> 'id') is distinct from p_season
     or (p_title = 'season-slayer' and (coalesce(prog.kills, 0) < 100 or lvl < 5))
     or (p_title = 'season-tamer' and (coalesce(prog.tames, 0) < 3 or coalesce(jsonb_array_length(sv -> 'tamed'), 0) < 1))
     or (p_title = 'season-climber' and (coalesce(prog.quests, 0) < 5 or lvl < 3)) then
    return query select 'notyet'::text, null::int; return;
  end if;

  perform pg_advisory_xact_lock(hashtext(p_season || '/' || p_title));
  select count(*) into used from public.guild_master_season_claims where season_id = p_season and title_id = p_title;
  if used >= cap then return query select 'full'::text, 0; return; end if;
  insert into public.guild_master_season_claims (season_id, title_id, user_id) values (p_season, p_title, uid);
  return query select 'claimed'::text, cap - used - 1;
end;
$$;

revoke all on function public.claim_seasonal_title(text, text) from public, anon;
grant execute on function public.claim_seasonal_title(text, text) to authenticated;
