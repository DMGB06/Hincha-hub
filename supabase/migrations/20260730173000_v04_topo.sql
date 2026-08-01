begin;

alter table public.rooms
  add column if not exists topo_config jsonb;

alter table public.rooms
  drop constraint if exists rooms_topo_config_valid;
alter table public.rooms
  add constraint rooms_topo_config_valid check (
    topo_config is null
    or (
      jsonb_typeof(topo_config) = 'object'
      and (topo_config->>'nRounds') in ('3', '5', '7')
      and (topo_config->>'voteEvery') in ('1', '2')
    )
  );

create table if not exists public.topo_vote_rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  after_round_index integer not null,
  votes jsonb not null default '{}'::jsonb,
  ejected_member_id uuid references public.room_members(id) on delete set null,
  ejected_was_topo boolean,
  created_at timestamptz not null default now(),
  constraint topo_vote_rounds_index_valid check (after_round_index > 0),
  constraint topo_vote_rounds_votes_object check (jsonb_typeof(votes) = 'object')
);

create index if not exists topo_vote_rounds_room_idx
  on public.topo_vote_rounds (room_id, after_round_index desc);

alter table public.topo_vote_rounds enable row level security;
revoke all on table public.topo_vote_rounds from anon, authenticated;

commit;
