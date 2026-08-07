-- Fix: credit_profile_answer podía corromper la racha diaria si dos
-- créditos "daily" del mismo perfil se procesaban fuera de orden (ej. dos
-- sesiones daily casi simultáneas cruzando la medianoche de America/Bogota,
-- donde la del día más nuevo se acredita antes que la del día anterior).
--
-- Antes: cualquier challenge_date entrante que no fuera igual al guardado
-- ni "guardado + 1" caía en el else → resetea daily_streak a 1 y además
-- RETROCEDE last_daily_date al día viejo que llegó tarde. Esto rompía la
-- racha real y podía negar la medalla daily_3_streak a alguien que sí jugó
-- días consecutivos.
--
-- Ahora: si el challenge_date entrante es ANTERIOR al ya guardado, se trata
-- como un crédito atrasado y no toca ni la racha ni la fecha (equivalente a
-- comparar con GREATEST() en vez de asumir que "lo último que llega es lo
-- más nuevo").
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
        when excluded.last_daily_date < streaks.last_daily_date
          then streaks.daily_streak
        when streaks.last_daily_date = excluded.last_daily_date
          then streaks.daily_streak
        when streaks.last_daily_date = excluded.last_daily_date - 1
          then streaks.daily_streak + 1
        else 1
      end,
      last_daily_date = case
        when excluded.last_daily_date < streaks.last_daily_date
          then streaks.last_daily_date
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

revoke execute on function public.credit_profile_answer(
  uuid, uuid, text, text, integer, integer, date
) from public, anon, authenticated;
