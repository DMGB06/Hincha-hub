begin;

-- Mode: allow impostor (and keep topo for any legacy rows during transition).
alter table public.rooms
  drop constraint if exists rooms_mode_valid;
alter table public.rooms
  add constraint rooms_mode_valid check (mode in ('classic', 'impostor', 'topo'));

update public.rooms
   set mode = 'impostor'
 where mode = 'topo';

alter table public.rooms
  drop constraint if exists rooms_mode_valid;
alter table public.rooms
  add constraint rooms_mode_valid check (mode in ('classic', 'impostor'));

-- Replace topo_config with impostor_config shape.
alter table public.rooms
  add column if not exists impostor_config jsonb;

update public.rooms
   set impostor_config = jsonb_build_object(
     'clueChannel', coalesce(topo_config->>'clueChannel', 'spoken')
   )
 where mode = 'impostor'
   and impostor_config is null
   and topo_config is not null;

alter table public.rooms
  drop constraint if exists rooms_impostor_config_valid;
alter table public.rooms
  add constraint rooms_impostor_config_valid check (
    impostor_config is null
    or (
      jsonb_typeof(impostor_config) = 'object'
      and (impostor_config->>'clueChannel') in ('spoken', 'typed')
    )
  );

-- Rename vote audit table if present.
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'topo_vote_rounds'
  ) and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'impostor_vote_rounds'
  ) then
    alter table public.topo_vote_rounds rename to impostor_vote_rounds;
  end if;
end $$;

create table if not exists public.impostor_vote_rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  after_round_index integer not null,
  votes jsonb not null default '{}'::jsonb,
  ejected_member_id uuid references public.room_members(id) on delete set null,
  ejected_was_impostor boolean,
  created_at timestamptz not null default now(),
  constraint impostor_vote_rounds_index_valid check (after_round_index > 0),
  constraint impostor_vote_rounds_votes_object check (jsonb_typeof(votes) = 'object')
);

-- Migrate column name if renamed from topo table.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'impostor_vote_rounds'
      and column_name = 'ejected_was_topo'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'impostor_vote_rounds'
      and column_name = 'ejected_was_impostor'
  ) then
    alter table public.impostor_vote_rounds
      rename column ejected_was_topo to ejected_was_impostor;
  end if;
end $$;

create index if not exists impostor_vote_rounds_room_idx
  on public.impostor_vote_rounds (room_id, after_round_index desc);

alter table public.impostor_vote_rounds enable row level security;
revoke all on table public.impostor_vote_rounds from anon, authenticated;

-- Word pool
create table if not exists public.content_impostor_words (
  id text primary key,
  word text not null,
  category text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_impostor_words_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_impostor_words_word_valid
    check (char_length(trim(word)) between 2 and 40)
);

create trigger content_impostor_words_set_updated_at
before update on public.content_impostor_words
for each row execute function public.set_updated_at();

alter table public.content_impostor_words enable row level security;
revoke all on table public.content_impostor_words from anon, authenticated;

insert into public.content_impostor_words (id, word, category) values
  ('iw01', 'Messi', 'jugador'),
  ('iw02', 'Maradona', 'jugador'),
  ('iw03', 'Ronaldo', 'jugador'),
  ('iw04', 'Neymar', 'jugador'),
  ('iw05', 'Mbappé', 'jugador'),
  ('iw06', 'Haaland', 'jugador'),
  ('iw07', 'Zidane', 'jugador'),
  ('iw08', 'Pelé', 'jugador'),
  ('iw09', 'Suárez', 'jugador'),
  ('iw10', 'James', 'jugador'),
  ('iw11', 'Falcao', 'jugador'),
  ('iw12', 'Valderrama', 'jugador'),
  ('iw13', 'Barcelona', 'club'),
  ('iw14', 'Real Madrid', 'club'),
  ('iw15', 'Manchester City', 'club'),
  ('iw16', 'Liverpool', 'club'),
  ('iw17', 'Boca Juniors', 'club'),
  ('iw18', 'River Plate', 'club'),
  ('iw19', 'Nacional', 'club'),
  ('iw20', 'Millonarios', 'club'),
  ('iw21', 'Atlético Nacional', 'club'),
  ('iw22', 'Flamengo', 'club'),
  ('iw23', 'Maracaná', 'estadio'),
  ('iw24', 'Camp Nou', 'estadio'),
  ('iw25', 'Wembley', 'estadio'),
  ('iw26', 'Azteca', 'estadio'),
  ('iw27', 'Monumental', 'estadio'),
  ('iw28', 'penal', 'termino'),
  ('iw29', 'offside', 'termino'),
  ('iw30', 'hat-trick', 'termino'),
  ('iw31', 'córner', 'termino'),
  ('iw32', 'var', 'termino'),
  ('iw33', 'tiki-taka', 'termino'),
  ('iw34', 'Mundial', 'evento'),
  ('iw35', 'Copa América', 'evento'),
  ('iw36', 'Champions', 'evento'),
  ('iw37', 'Balón de Oro', 'evento'),
  ('iw38', 'árbitro', 'termino'),
  ('iw39', 'portero', 'termino'),
  ('iw40', 'delantero', 'termino'),
  ('iw41', 'mediocampista', 'termino'),
  ('iw42', 'lateral', 'termino'),
  ('iw43', 'Colombia', 'seleccion'),
  ('iw44', 'Argentina', 'seleccion'),
  ('iw45', 'Brasil', 'seleccion'),
  ('iw46', 'Francia', 'seleccion'),
  ('iw47', 'Alemania', 'seleccion'),
  ('iw48', 'Uruguay', 'seleccion')
on conflict (id) do update
  set word = excluded.word,
      category = excluded.category,
      active = true,
      updated_at = now();

commit;
