-- Fantasy Survivor HQ: Invitation acceptance status
-- Run once in Supabase SQL Editor after deploying the invite-player Edge Function.

create or replace function public.mark_league_player_registered()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null
     and (old.email_confirmed_at is null or old.email_confirmed_at is distinct from new.email_confirmed_at) then
    update public.league_players
      set invite_status = 'registered'
      where profile_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_confirmed on auth.users;

create trigger on_auth_user_email_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  execute function public.mark_league_player_registered();
