-- AV2: persist avatar paper-doll recipe (JSON), not a rendered image.
alter table public.profiles
  add column if not exists avatar_look jsonb;

comment on column public.profiles.avatar_look is
  'AvatarLook schema v1 recipe (slots/ids/colors). Null = use client default until saved.';

-- Soft size guard (looks are tiny; reject absurd payloads at DB too).
alter table public.profiles
  drop constraint if exists profiles_avatar_look_size;

alter table public.profiles
  add constraint profiles_avatar_look_size
  check (
    avatar_look is null
    or pg_column_size(avatar_look) <= 8192
  );
