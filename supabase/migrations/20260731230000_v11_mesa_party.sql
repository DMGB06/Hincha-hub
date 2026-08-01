-- v11: juegos "party" de la mesa (Duelo Relámpago, Torre de Presión,
-- Hinchada vs Hinchada, Festejo Relámpago). Se registran en public.games
-- para que room_rounds pueda persistir sus resultados (FK game_slug).
-- No aparecen en Solo (enabled_solo = false) ni usan tablas de contenido
-- propias: reutilizan los pools existentes (trivia, either/or…).

insert into public.games (
  slug, name_es, description_es, enabled_solo, enabled_mesa,
  target_duration_sec, items_per_session
)
values
  ('party_duelo', 'Duelo Relámpago', 'Duelos 1v1: el primero en acertar gana. Los demás apuestan.', false, true, 180, 8),
  ('party_torre', 'Torre de Presión', 'Por turnos: cada error suma inestabilidad hasta que la torre cae.', false, true, 180, 12),
  ('party_hinchada', 'Hinchada vs Hinchada', 'Dos equipos, postas de preguntas: gana la hinchada con más goles.', false, true, 240, 12),
  ('party_festejo', 'Festejo Relámpago', 'Uno actúa el festejo secreto y el resto adivina en vivo.', false, true, 240, 8)
on conflict (slug) do update set
  name_es = excluded.name_es,
  description_es = excluded.description_es,
  enabled_solo = excluded.enabled_solo,
  enabled_mesa = excluded.enabled_mesa,
  target_duration_sec = excluded.target_duration_sec,
  items_per_session = excluded.items_per_session;
