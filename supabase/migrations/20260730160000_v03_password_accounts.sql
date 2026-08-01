begin;

alter table public.profiles
  add column if not exists password_hash text;

-- Cuentas nuevas deben tener contraseña; perfiles viejos sin hash quedan
-- usables solo por cookie hasta que se borren o migren.
alter table public.profiles
  drop constraint if exists profiles_password_hash_present;
alter table public.profiles
  add constraint profiles_password_hash_present check (
    deleted_at is not null
    or password_hash is null
    or char_length(password_hash) >= 20
  );

create or replace function public.activate_profile(
  p_guest_id uuid,
  p_alias text,
  p_avatar_key text,
  p_password_hash text
)
returns table (
  id uuid,
  guest_id uuid,
  alias text,
  avatar_key text,
  xp integer,
  level integer,
  deleted_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  published_scores integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_answer record;
  v_published integer := 0;
begin
  if p_password_hash is null or char_length(p_password_hash) < 20 then
    raise exception 'password_hash requerido' using errcode = 'HH003';
  end if;

  begin
    insert into public.profiles (guest_id, alias, avatar_key, password_hash)
    values (p_guest_id, p_alias, p_avatar_key, p_password_hash)
    returning * into v_profile;
  exception
    when unique_violation then
      if position('profiles_guest_id_key' in sqlerrm) > 0 then
        raise exception 'el invitado ya tiene perfil local'
          using errcode = 'HH001';
      end if;
      raise exception 'alias en uso' using errcode = 'HH002';
  end;

  for v_answer in
    select answers.id,
           answers.score,
           answers.duration_ms,
           sessions.mode,
           sessions.game_slug,
           sessions.challenge_date
      from public.solo_answers as answers
      join public.solo_sessions as sessions
        on sessions.id = answers.session_id
     where sessions.guest_id = p_guest_id
       and answers.profile_id is null
     order by answers.created_at asc, answers.id asc
     for update of answers
  loop
    update public.solo_answers
       set profile_id = v_profile.id
     where solo_answers.id = v_answer.id
       and solo_answers.profile_id is null;

    if found then
      perform public.credit_profile_answer(
        v_profile.id, v_answer.id, v_answer.mode, v_answer.game_slug,
        v_answer.score, v_answer.duration_ms, v_answer.challenge_date
      );
      v_published := v_published + 1;
    end if;
  end loop;

  select * into v_profile from public.profiles where profiles.id = v_profile.id;

  return query
    select v_profile.id,
           v_profile.guest_id,
           v_profile.alias::text,
           v_profile.avatar_key::text,
           v_profile.xp,
           v_profile.level,
           v_profile.deleted_at,
           v_profile.created_at,
           v_profile.updated_at,
           v_published;
end;
$$;

create or replace function public.soft_delete_profile(p_profile_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
     set alias = 'deleted-' || left(p_profile_id::text, 8),
         avatar_key = null,
         password_hash = null,
         xp = 0,
         level = 1,
         deleted_at = now()
   where id = p_profile_id and deleted_at is null;

  if not found then
    return false;
  end if;

  delete from public.solo_leaderboard_entries where profile_id = p_profile_id;
  delete from public.profile_medals where profile_id = p_profile_id;
  delete from public.profile_streaks where profile_id = p_profile_id;

  update public.solo_answers
     set profile_id = null
   where profile_id = p_profile_id;

  return true;
end;
$$;

-- Reemplaza grants de la firma anterior (3 args) por la nueva (4 args).
revoke execute on function public.activate_profile(uuid, text, text)
  from public, anon, authenticated, service_role;
revoke execute on function public.activate_profile(uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.activate_profile(uuid, text, text, text)
  to service_role;

commit;
