-- Fantasy Survivor HQ — initial database schema
-- Run this in the Supabase SQL Editor for a new project.
-- Private league records belong in Supabase, never in the public GitHub repository.

create extension if not exists pgcrypto;

-- Profiles are linked to Supabase Auth accounts. New users are created by the
-- auth trigger below; commissioner promotion is performed explicitly by an admin.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'player' check (role in ('player', 'commissioner')),
  created_at timestamptz not null default now()
);

create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  season_number integer not null unique,
  title text not null,
  status text not null default 'setup' check (status in ('setup', 'active', 'completed', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  episode_number integer not null,
  title text,
  aired_on date,
  status text not null default 'upcoming' check (status in ('upcoming', 'scoring', 'finalized')),
  created_at timestamptz not null default now(),
  unique (season_id, episode_number)
);

create table if not exists public.contestants (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  full_name text not null,
  tribe text,
  status text not null default 'active' check (status in ('active', 'eliminated', 'winner')),
  eliminated_episode_id uuid references public.episodes(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (season_id, full_name)
);

create table if not exists public.fantasy_teams (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete restrict,
  team_name text,
  created_at timestamptz not null default now(),
  unique (season_id, player_id)
);

create table if not exists public.roster_slots (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.fantasy_teams(id) on delete cascade,
  slot_number smallint not null check (slot_number between 1 and 5),
  contestant_id uuid not null references public.contestants(id) on delete restrict,
  replaced_at timestamptz,
  replacement_approved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (team_id, slot_number),
  unique (team_id, contestant_id)
);

-- Scoring events define the event type and its configured point value.
-- The ledger stores actual awards; corrections should be additive entries.
create table if not exists public.scoring_events (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  event_code text not null,
  event_name text not null,
  default_points integer not null,
  active boolean not null default true,
  unique (season_id, event_code)
);

create table if not exists public.score_entries (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete set null,
  team_id uuid not null references public.fantasy_teams(id) on delete restrict,
  contestant_id uuid references public.contestants(id) on delete restrict,
  scoring_event_id uuid references public.scoring_events(id) on delete restrict,
  points integer not null,
  explanation text,
  correction_of uuid references public.score_entries(id) on delete restrict,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.bonus_questions (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete set null,
  question text not null,
  answer_type text not null default 'text' check (answer_type in ('text', 'contestant', 'number', 'multiple_choice')),
  points integer not null default 0,
  closes_at timestamptz,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

-- Correct answers are isolated from the player-visible question table.
create table if not exists public.bonus_question_keys (
  question_id uuid primary key references public.bonus_questions(id) on delete cascade,
  correct_answer text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.bonus_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.bonus_questions(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  answer text not null,
  submitted_at timestamptz not null default now(),
  unique (question_id, player_id)
);

create table if not exists public.bonus_awards (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete set null,
  player_id uuid not null references public.profiles(id) on delete restrict,
  question_id uuid references public.bonus_questions(id) on delete set null,
  points integer not null,
  explanation text not null,
  correction_of uuid references public.bonus_awards(id) on delete restrict,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  season_id uuid references public.seasons(id) on delete cascade,
  title text not null,
  body text not null,
  published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Create a profile automatically when an authenticated user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(coalesce(new.email, 'player'), '@', 1))
  );
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'on_auth_user_created'
      and tgrelid = 'auth.users'::regclass
  ) then
    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute procedure public.handle_new_user();
  end if;
end;
$$;

-- Security-definer helper avoids recursive RLS checks on profiles.
create or replace function public.is_commissioner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'commissioner'
  );
$$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles, public.seasons, public.episodes, public.contestants,
  public.fantasy_teams, public.roster_slots, public.scoring_events,
  public.score_entries, public.bonus_questions, public.bonus_question_keys, public.bonus_answers,
  public.bonus_awards, public.announcements
to authenticated;

alter table public.profiles enable row level security;
alter table public.seasons enable row level security;
alter table public.episodes enable row level security;
alter table public.contestants enable row level security;
alter table public.fantasy_teams enable row level security;
alter table public.roster_slots enable row level security;
alter table public.scoring_events enable row level security;
alter table public.score_entries enable row level security;
alter table public.bonus_questions enable row level security;
alter table public.bonus_question_keys enable row level security;
alter table public.bonus_answers enable row level security;
alter table public.bonus_awards enable row level security;
alter table public.announcements enable row level security;

-- Profiles: authenticated league members can see names/roles; only commissioner
-- can manage profiles/roles. Users cannot promote themselves.
create policy "Authenticated users can view profiles" on public.profiles
  for select to authenticated using (true);
create policy "Commissioner manages profiles" on public.profiles
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

-- League reference data is visible to signed-in members; commissioner manages it.
create policy "Members view seasons" on public.seasons
  for select to authenticated using (true);
create policy "Commissioner manages seasons" on public.seasons
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Members view episodes" on public.episodes
  for select to authenticated using (true);
create policy "Commissioner manages episodes" on public.episodes
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Members view contestants" on public.contestants
  for select to authenticated using (true);
create policy "Commissioner manages contestants" on public.contestants
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Members view teams" on public.fantasy_teams
  for select to authenticated using (true);
create policy "Commissioner manages teams" on public.fantasy_teams
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Members view rosters" on public.roster_slots
  for select to authenticated using (true);
create policy "Commissioner manages rosters" on public.roster_slots
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Members view scoring events" on public.scoring_events
  for select to authenticated using (true);
create policy "Commissioner manages scoring events" on public.scoring_events
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Members view score ledger" on public.score_entries
  for select to authenticated using (true);
create policy "Commissioner inserts score ledger entries" on public.score_entries
  for insert to authenticated with check (public.is_commissioner());

create policy "Members view published bonus questions" on public.bonus_questions
  for select to authenticated using (published or public.is_commissioner());
create policy "Commissioner manages bonus questions" on public.bonus_questions
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Commissioner manages bonus answer keys" on public.bonus_question_keys
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Players view own bonus answers" on public.bonus_answers
  for select to authenticated using (player_id = (select auth.uid()) or public.is_commissioner());
create policy "Players submit own open bonus answers" on public.bonus_answers
  for insert to authenticated
  with check (
    player_id = (select auth.uid())
    and exists (
      select 1 from public.bonus_questions q
      where q.id = question_id and q.published = true
        and (q.closes_at is null or q.closes_at > now())
    )
  );
create policy "Players update own bonus answers before close" on public.bonus_answers
  for update to authenticated
  using (
    player_id = (select auth.uid())
    and exists (
      select 1 from public.bonus_questions q
      where q.id = question_id and q.published = true
        and (q.closes_at is null or q.closes_at > now())
    )
  )
  with check (
    player_id = (select auth.uid())
    and exists (
      select 1 from public.bonus_questions q
      where q.id = question_id and q.published = true
        and (q.closes_at is null or q.closes_at > now())
    )
  );
create policy "Commissioner manages bonus answers" on public.bonus_answers
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());

create policy "Members view bonus awards" on public.bonus_awards
  for select to authenticated using (true);
create policy "Commissioner inserts bonus awards" on public.bonus_awards
  for insert to authenticated with check (public.is_commissioner());

create policy "Members view published announcements" on public.announcements
  for select to authenticated using (published or public.is_commissioner());
create policy "Commissioner manages announcements" on public.announcements
  for all to authenticated using (public.is_commissioner())
  with check (public.is_commissioner());


-- Keep scoring history append-only: corrections are new linked entries, never edits.
create or replace function public.prevent_ledger_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Scoring history is append-only. Add a correction entry instead.';
end;
$$;

create trigger score_entries_append_only
  before update or delete on public.score_entries
  for each row execute procedure public.prevent_ledger_mutation();

create trigger bonus_awards_append_only
  before update or delete on public.bonus_awards
  for each row execute procedure public.prevent_ledger_mutation();

-- Useful indexes for common dashboard and scoring queries.
create index if not exists idx_episodes_season on public.episodes(season_id, episode_number);
create index if not exists idx_contestants_season on public.contestants(season_id, full_name);
create index if not exists idx_teams_season on public.fantasy_teams(season_id);
create index if not exists idx_rosters_team on public.roster_slots(team_id);
create index if not exists idx_score_entries_team on public.score_entries(team_id, created_at);
create index if not exists idx_score_entries_episode on public.score_entries(episode_id);
create index if not exists idx_bonus_answers_question on public.bonus_answers(question_id);
create index if not exists idx_bonus_awards_player on public.bonus_awards(player_id, created_at);


-- Commissioner-managed league roster, independent of authentication accounts.
-- Email addresses are intentionally not stored here; invitations are sent in Supabase Auth.
create table if not exists public.league_players (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  profile_id uuid unique references public.profiles(id) on delete set null,
  invite_status text not null default 'pending' check (invite_status in ('pending', 'invited', 'registered')),
  created_at timestamptz not null default now()
);
create unique index if not exists idx_league_players_name on public.league_players (lower(display_name));
create unique index if not exists idx_league_players_display_name_exact on public.league_players (display_name);
grant select, insert, update, delete on public.league_players to authenticated;
alter table public.league_players enable row level security;
do $
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'league_players'
      and policyname = 'Commissioner manages league players'
  ) then
    create policy "Commissioner manages league players" on public.league_players
      for all to authenticated using (public.is_commissioner())
      with check (public.is_commissioner());
  end if;
end;
$;
insert into public.league_players (display_name)
values ('Kira'),
       ('Jay'),
       ('Kennedy'),
       ('Camden'),
       ('Hunter'),
       ('Cayli'),
       ('Crew'),
       ('Jacinda'),
       ('Eric'),
       ('Savannah'),
       ('Corene'),
       ('Brielle'),
       ('Evan')
on conflict (lower(display_name)) do nothing;
