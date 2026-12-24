-- Fantasy Survivor HQ: Player Management migration
-- Additive migration only. This does not drop or overwrite existing data.

create table if not exists public.league_players (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  profile_id uuid unique references public.profiles(id) on delete set null,
  invite_status text not null default 'pending'
    check (invite_status in ('pending', 'invited', 'registered')),
  created_at timestamptz not null default now()
);

create unique index if not exists idx_league_players_name
  on public.league_players (lower(display_name));

create unique index if not exists idx_league_players_display_name_exact
  on public.league_players (display_name);

grant select, insert, update, delete on public.league_players to authenticated;
alter table public.league_players enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'league_players'
      and policyname = 'Commissioner manages league players'
  ) then
    create policy "Commissioner manages league players"
      on public.league_players
      for all to authenticated
      using (public.is_commissioner())
      with check (public.is_commissioner());
  end if;
end;
$$;

insert into public.league_players (display_name)
values
  ('Kira'),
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
