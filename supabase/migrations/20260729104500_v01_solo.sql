begin;

create extension if not exists pgcrypto;

create table public.guest_sessions (
  id uuid primary key default gen_random_uuid(),
  nick varchar(24),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  constraint guest_sessions_nick_valid
    check (nick is null or char_length(trim(nick)) between 2 and 24)
);

create table public.games (
  slug text primary key,
  name_es text not null,
  description_es text not null,
  enabled_solo boolean not null default false,
  target_duration_sec smallint not null,
  items_per_session smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint games_slug_valid check (slug ~ '^[a-z0-9_]+$'),
  constraint games_target_duration_valid check (target_duration_sec between 10 and 600),
  constraint games_items_per_session_valid check (items_per_session between 1 and 100)
);

create table public.trivia_questions (
  id text primary key,
  prompt text not null,
  choices jsonb not null,
  correct_index smallint not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trivia_questions_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint trivia_questions_prompt_valid check (char_length(trim(prompt)) between 1 and 500),
  constraint trivia_questions_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint trivia_questions_choices_count check (jsonb_array_length(choices) between 2 and 8),
  constraint trivia_questions_correct_index_valid
    check (correct_index >= 0 and correct_index < jsonb_array_length(choices))
);

create table public.either_or_questions (
  id text primary key,
  prompt text not null,
  option_a text not null,
  option_b text not null,
  correct char(1) not null,
  fact_note text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint either_or_questions_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint either_or_questions_prompt_valid check (char_length(trim(prompt)) between 1 and 500),
  constraint either_or_questions_option_a_valid check (char_length(trim(option_a)) between 1 and 250),
  constraint either_or_questions_option_b_valid check (char_length(trim(option_b)) between 1 and 250),
  constraint either_or_questions_correct_valid check (correct in ('A', 'B'))
);

create table public.daily_challenges (
  challenge_date date primary key,
  game_slug text not null references public.games(slug) on update cascade,
  seed_hash text not null unique,
  timezone text not null default 'America/Bogota',
  created_at timestamptz not null default now(),
  constraint daily_challenges_seed_valid check (char_length(seed_hash) between 16 and 256),
  constraint daily_challenges_timezone_valid check (char_length(trim(timezone)) between 1 and 100)
);

create table public.solo_sessions (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guest_sessions(id) on delete cascade,
  mode text not null,
  game_slug text not null references public.games(slug) on update cascade,
  challenge_date date references public.daily_challenges(challenge_date),
  content_snapshot jsonb not null,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  submitted boolean not null default false,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint solo_sessions_mode_valid check (mode in ('practice', 'daily')),
  constraint solo_sessions_content_array check (jsonb_typeof(content_snapshot) = 'array'),
  constraint solo_sessions_content_not_empty check (jsonb_array_length(content_snapshot) > 0),
  constraint solo_sessions_time_valid check (ends_at > started_at),
  constraint solo_sessions_daily_date_valid check (
    (mode = 'daily' and challenge_date is not null)
    or (mode = 'practice' and challenge_date is null)
  ),
  constraint solo_sessions_submission_valid check (
    (submitted = false and submitted_at is null)
    or (submitted = true and submitted_at is not null)
  )
);

create table public.solo_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.solo_sessions(id) on delete cascade,
  answers jsonb not null,
  score integer not null,
  duration_ms integer not null,
  correct_count smallint not null,
  total_count smallint not null,
  created_at timestamptz not null default now(),
  constraint solo_answers_answers_array check (jsonb_typeof(answers) = 'array'),
  constraint solo_answers_score_valid check (score >= 0),
  constraint solo_answers_duration_valid check (duration_ms >= 0),
  constraint solo_answers_counts_valid check (
    total_count > 0 and correct_count >= 0 and correct_count <= total_count
  )
);

create index guest_sessions_last_seen_idx
  on public.guest_sessions (last_seen_at desc);

create index solo_sessions_guest_started_idx
  on public.solo_sessions (guest_id, started_at desc);

create index solo_sessions_practice_limit_idx
  on public.solo_sessions (guest_id, started_at desc)
  where mode = 'practice';

create index solo_sessions_daily_idx
  on public.solo_sessions (guest_id, challenge_date)
  where mode = 'daily';

create index solo_answers_score_idx
  on public.solo_answers (score desc);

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

create trigger games_set_updated_at
before update on public.games
for each row execute function public.set_updated_at();

create trigger trivia_questions_set_updated_at
before update on public.trivia_questions
for each row execute function public.set_updated_at();

create trigger either_or_questions_set_updated_at
before update on public.either_or_questions
for each row execute function public.set_updated_at();

alter table public.guest_sessions enable row level security;
alter table public.games enable row level security;
alter table public.trivia_questions enable row level security;
alter table public.either_or_questions enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.solo_sessions enable row level security;
alter table public.solo_answers enable row level security;

-- No client policies are created in v0.1. All reads and writes go through
-- trusted Next.js route handlers using the service-role key.

commit;
