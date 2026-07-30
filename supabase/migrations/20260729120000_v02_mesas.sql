begin;

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'lobby',
  host_member_id uuid,
  mode text not null default 'classic',
  max_players smallint not null default 8,
  created_by_guest_id uuid references public.guest_sessions(id) on delete set null,
  empty_since timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rooms_code_valid check (code ~ '^GOL-[A-Z0-9]{4}$'),
  constraint rooms_status_valid check (status in ('lobby', 'playing', 'finished', 'expired')),
  constraint rooms_mode_valid check (mode in ('classic', 'topo')),
  constraint rooms_max_players_valid check (max_players between 2 and 8)
);

create table public.room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  guest_id uuid not null references public.guest_sessions(id) on delete cascade,
  nick text not null,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  is_connected boolean not null default false,
  total_score integer not null default 0,
  alive boolean not null default true,
  is_ghost boolean not null default false,
  constraint room_members_nick_len check (char_length(trim(nick)) between 3 and 16)
);

create unique index room_members_nick_unique
  on public.room_members (room_id, lower(nick))
  where left_at is null;

create index room_members_room_joined_idx
  on public.room_members (room_id, joined_at asc);

create table public.room_rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  round_index integer not null,
  game_slug text not null references public.games(slug) on update cascade,
  content_snapshot jsonb not null default '[]'::jsonb,
  seed text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  meta jsonb,
  constraint room_rounds_index_valid check (round_index > 0),
  unique (room_id, round_index)
);

create table public.room_round_results (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.room_rounds(id) on delete cascade,
  member_id uuid not null references public.room_members(id) on delete cascade,
  placement smallint not null,
  points smallint not null,
  raw_score integer,
  answered_ms integer,
  created_at timestamptz not null default now(),
  constraint room_round_results_placement_valid check (placement >= 1),
  constraint room_round_results_points_valid check (points in (0, 1, 2, 3, 5)),
  unique (round_id, member_id)
);

create table public.content_club_dna (
  id text primary key,
  names jsonb not null,
  puzzle_type text not null,
  answer text not null,
  accepted_aliases jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_club_dna_names_array check (jsonb_typeof(names) = 'array'),
  constraint content_club_dna_names_count check (jsonb_array_length(names) = 4),
  constraint content_club_dna_type_valid check (puzzle_type in ('who_out', 'what_links')),
  constraint content_club_dna_answer_valid check (char_length(trim(answer)) between 1 and 120)
);

create trigger rooms_set_updated_at
before update on public.rooms
for each row execute function public.set_updated_at();

create trigger content_club_dna_set_updated_at
before update on public.content_club_dna
for each row execute function public.set_updated_at();

alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.room_rounds enable row level security;
alter table public.room_round_results enable row level security;
alter table public.content_club_dna enable row level security;

alter table public.games
  add column if not exists enabled_mesa boolean not null default false;

insert into public.games (
  slug,
  name_es,
  description_es,
  enabled_solo,
  enabled_mesa,
  target_duration_sec,
  items_per_session
)
values
  ('trivia_speed', 'Trivia Speed', 'Preguntas rápidas de fútbol', true, true, 45, 8),
  ('either_or', 'Este o Aquel', 'Elegí la opción correcta', true, true, 40, 8),
  ('club_dna', 'Club DNA', '¿Quién sobra o qué los une?', true, true, 40, 1)
on conflict (slug) do update set
  name_es = excluded.name_es,
  description_es = excluded.description_es,
  enabled_solo = excluded.enabled_solo,
  enabled_mesa = excluded.enabled_mesa,
  target_duration_sec = excluded.target_duration_sec,
  items_per_session = excluded.items_per_session;

commit;
