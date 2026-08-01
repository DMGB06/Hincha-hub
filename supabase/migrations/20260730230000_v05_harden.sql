begin;

-- Defense-in-depth: revoke client roles on legacy v01/v02 tables
-- (RLS already denies; revoke matches v03/v04 pattern).
revoke all on table public.guest_sessions from anon, authenticated;
revoke all on table public.games from anon, authenticated;
revoke all on table public.trivia_questions from anon, authenticated;
revoke all on table public.either_or_questions from anon, authenticated;
revoke all on table public.daily_challenges from anon, authenticated;
revoke all on table public.solo_sessions from anon, authenticated;
revoke all on table public.solo_answers from anon, authenticated;
revoke all on table public.rooms from anon, authenticated;
revoke all on table public.room_members from anon, authenticated;
revoke all on table public.room_rounds from anon, authenticated;
revoke all on table public.room_round_results from anon, authenticated;
revoke all on table public.content_club_dna from anon, authenticated;

-- Purge guests idle beyond p_days with no active profile (service_role only).
create or replace function public.purge_expired_guests(p_days integer default 30)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  if p_days is null or p_days < 1 then
    raise exception 'p_days must be >= 1';
  end if;

  with doomed as (
    select g.id
      from public.guest_sessions g
      left join public.profiles p
        on p.guest_id = g.id
       and p.deleted_at is null
     where g.last_seen_at < (now() - make_interval(days => p_days))
       and p.id is null
  ),
  del as (
    delete from public.guest_sessions g
     using doomed d
     where g.id = d.id
    returning g.id
  )
  select count(*)::integer into deleted_count from del;

  return coalesce(deleted_count, 0);
end;
$$;

revoke all on function public.purge_expired_guests(integer)
  from public, anon, authenticated;
grant execute on function public.purge_expired_guests(integer) to service_role;

commit;
