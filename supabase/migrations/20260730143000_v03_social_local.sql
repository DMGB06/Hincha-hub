begin;

-- Definida en 20260729104500_v01_solo.sql; se repite para que esta migración
-- sea autosuficiente si se aplica sobre una base parcial.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null unique references public.guest_sessions(id) on delete restrict,
  alias varchar(16) not null,
  avatar_key varchar(32),
  xp integer not null default 0,
  level integer not null default 1,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_alias_valid check (
    alias = trim(alias)
    and char_length(alias) between 3 and 16
  ),
  constraint profiles_avatar_key_valid check (
    avatar_key is null or avatar_key ~ '^[a-z0-9_-]{1,32}$'
  ),
  constraint profiles_xp_valid check (xp >= 0),
  constraint profiles_level_valid check (level = 1 + floor(xp / 100.0)::integer)
);

create unique index profiles_active_alias_unique
  on public.profiles (lower(alias))
  where deleted_at is null;

create table public.profile_medals (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  medal_key text not null,
  earned_at timestamptz not null default now(),
  primary key (profile_id, medal_key),
  constraint profile_medals_key_valid check (
    medal_key in ('first_publish', 'daily_3_streak', 'score_1000')
  )
);

create table public.profile_streaks (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  daily_streak integer not null default 0,
  last_daily_date date,
  constraint profile_streaks_value_valid check (daily_streak >= 0),
  constraint profile_streaks_date_valid check (
    (daily_streak = 0 and last_daily_date is null)
    or (daily_streak > 0 and last_daily_date is not null)
  )
);

create table public.solo_leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  game_slug text not null references public.games(slug) on update cascade,
  best_score integer not null,
  duration_ms integer not null,
  source_answer_id uuid references public.solo_answers(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (profile_id, game_slug),
  constraint solo_leaderboard_score_valid check (best_score >= 0),
  constraint solo_leaderboard_duration_valid check (duration_ms >= 0)
);

create index solo_leaderboard_ranking_idx
  on public.solo_leaderboard_entries
  (game_slug, best_score desc, duration_ms asc);

alter table public.solo_answers
  add column profile_id uuid references public.profiles(id) on delete set null;

create index solo_answers_profile_created_idx
  on public.solo_answers (profile_id, created_at desc)
  where profile_id is not null;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger solo_leaderboard_entries_set_updated_at
before update on public.solo_leaderboard_entries
for each row execute function public.set_updated_at();

-- Reglas de progresión compartidas por el submit en vivo y el backfill de
-- activación. Asume que la respuesta ya quedó atada al perfil, así que cada
-- solo_answers acredita XP/medallas/racha/LB exactamente una vez.
create or replace function public.credit_profile_answer(
  p_profile_id uuid,
  p_answer_id uuid,
  p_mode text,
  p_game_slug text,
  p_score integer,
  p_duration_ms integer,
  p_challenge_date date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_daily_streak integer;
begin
  if p_mode not in ('practice', 'daily') then
    raise exception 'modo solo inválido: %', p_mode;
  end if;
  if p_mode = 'daily' and p_challenge_date is null then
    raise exception 'una publicación daily requiere challenge_date';
  end if;

  update public.profiles
     set xp = profiles.xp + case when p_mode = 'daily' then 25 else 10 end,
         level = 1 + floor(
           (profiles.xp + case when p_mode = 'daily' then 25 else 10 end) / 100.0
         )::integer
   where id = p_profile_id;

  insert into public.profile_medals (profile_id, medal_key)
  values (p_profile_id, 'first_publish')
  on conflict do nothing;

  if p_score >= 1000 then
    insert into public.profile_medals (profile_id, medal_key)
    values (p_profile_id, 'score_1000')
    on conflict do nothing;
  end if;

  if p_mode = 'daily' then
    insert into public.profile_streaks as streaks (
      profile_id, daily_streak, last_daily_date
    )
    values (p_profile_id, 1, p_challenge_date)
    on conflict (profile_id) do update set
      daily_streak = case
        when streaks.last_daily_date = excluded.last_daily_date
          then streaks.daily_streak
        when streaks.last_daily_date = excluded.last_daily_date - 1
          then streaks.daily_streak + 1
        else 1
      end,
      last_daily_date = case
        when streaks.last_daily_date = excluded.last_daily_date
          then streaks.last_daily_date
        else excluded.last_daily_date
      end
    returning streaks.daily_streak into v_daily_streak;

    if v_daily_streak >= 3 then
      insert into public.profile_medals (profile_id, medal_key)
      values (p_profile_id, 'daily_3_streak')
      on conflict do nothing;
    end if;
  end if;

  insert into public.solo_leaderboard_entries as entries (
    profile_id, game_slug, best_score, duration_ms, source_answer_id
  )
  values (
    p_profile_id, p_game_slug, p_score, p_duration_ms, p_answer_id
  )
  on conflict (profile_id, game_slug) do update set
    best_score = excluded.best_score,
    duration_ms = excluded.duration_ms,
    source_answer_id = excluded.source_answer_id
  where excluded.best_score > entries.best_score
     or (
       excluded.best_score = entries.best_score
       and excluded.duration_ms < entries.duration_ms
     );
end;
$$;

-- Publica la respuesta recién enviada. Es idempotente: solo acredita cuando
-- logra pasar profile_id de null al perfil activo.
create or replace function public.apply_profile_submission(
  p_guest_id uuid,
  p_answer_id uuid,
  p_mode text,
  p_game_slug text,
  p_score integer,
  p_duration_ms integer,
  p_challenge_date date default null
)
returns table (profile_id uuid, alias text, xp integer, level integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_attached boolean;
begin
  -- Las columnas de RETURNS TABLE son variables plpgsql, así que toda
  -- referencia a columnas homónimas (profile_id, alias, xp, level) va calificada.

  -- Serializa contra activate_profile del mismo invitado: sin esto un submit
  -- que cae durante la activación no vería el perfil todavía sin commitear y
  -- su score quedaría sin publicar.
  perform 1 from public.guest_sessions
   where guest_sessions.id = p_guest_id
   for update;

  select *
    into v_profile
    from public.profiles
   where profiles.guest_id = p_guest_id and profiles.deleted_at is null
   for update;

  if not found then
    return;
  end if;

  update public.solo_answers
     set profile_id = v_profile.id
   where solo_answers.id = p_answer_id
     and solo_answers.profile_id is null
     and exists (
       select 1
         from public.solo_sessions
        where solo_sessions.id = solo_answers.session_id
          and solo_sessions.guest_id = p_guest_id
     );
  v_attached := found;

  if v_attached then
    perform public.credit_profile_answer(
      v_profile.id, p_answer_id, p_mode, p_game_slug,
      p_score, p_duration_ms, p_challenge_date
    );
    select * into v_profile from public.profiles where profiles.id = v_profile.id;
  elsif not exists (
    select 1
      from public.solo_answers
      join public.solo_sessions
        on solo_sessions.id = solo_answers.session_id
     where solo_answers.id = p_answer_id
       and solo_sessions.guest_id = p_guest_id
  ) then
    raise exception 'solo_answers % no pertenece al invitado %',
      p_answer_id, p_guest_id;
  end if;

  return query
    select v_profile.id, v_profile.alias::text, v_profile.xp, v_profile.level;
end;
$$;

-- Activa el perfil local y publica en la misma transacción los scores previos
-- del invitado (en orden cronológico, para que la racha Daily quede correcta).
create or replace function public.activate_profile(
  p_guest_id uuid,
  p_alias text,
  p_avatar_key text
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
  -- Mismo orden de locks que apply_profile_submission (guest → perfil) para
  -- serializar sin deadlocks el submit concurrente del mismo invitado.
  -- Un answer insertado durante esta TX lo acredita apply_profile_submission
  -- al tomar el lock (idempotente por profile_id null).
  perform 1 from public.guest_sessions
   where guest_sessions.id = p_guest_id
   for update;

  begin
    insert into public.profiles (guest_id, alias, avatar_key)
    values (p_guest_id, p_alias, p_avatar_key)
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

-- Borrado local: anonimiza el alias y corta toda asociación pública o de
-- progresión. Las partidas (solo_sessions / solo_answers) se conservan.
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

alter table public.profiles enable row level security;
alter table public.profile_medals enable row level security;
alter table public.profile_streaks enable row level security;
alter table public.solo_leaderboard_entries enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.profile_medals from anon, authenticated;
revoke all on table public.profile_streaks from anon, authenticated;
revoke all on table public.solo_leaderboard_entries from anon, authenticated;

revoke execute on function public.credit_profile_answer(
  uuid, uuid, text, text, integer, integer, date
) from public, anon, authenticated;
revoke execute on function public.apply_profile_submission(
  uuid, uuid, text, text, integer, integer, date
) from public, anon, authenticated;
revoke execute on function public.activate_profile(uuid, text, text)
  from public, anon, authenticated;
revoke execute on function public.soft_delete_profile(uuid)
  from public, anon, authenticated;

grant execute on function public.apply_profile_submission(
  uuid, uuid, text, text, integer, integer, date
) to service_role;
grant execute on function public.activate_profile(uuid, text, text)
  to service_role;
grant execute on function public.soft_delete_profile(uuid) to service_role;

commit;
