begin;

-- One active seat per guest per room (anti multi-asiento / spoiler).
create unique index if not exists room_members_active_guest_uidx
  on public.room_members (room_id, guest_id)
  where left_at is null;

commit;
