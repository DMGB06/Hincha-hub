begin;

insert into public.games (
  slug,
  name_es,
  description_es,
  enabled_solo,
  target_duration_sec,
  items_per_session
)
values
  ('trivia_speed', 'Trivia Speed', 'Preguntas rápidas de fútbol', true, 45, 8),
  ('either_or', 'Este o Aquel', 'Elegí la opción correcta', true, 40, 8)
on conflict (slug) do update set
  name_es = excluded.name_es,
  description_es = excluded.description_es,
  enabled_solo = excluded.enabled_solo,
  target_duration_sec = excluded.target_duration_sec,
  items_per_session = excluded.items_per_session;

insert into public.trivia_questions (id, prompt, choices, correct_index)
values
  ('tr01', '¿Qué selección ganó el Mundial 2022?', '["Brasil","Francia","Argentina","Croacia"]'::jsonb, 2),
  ('tr02', '¿En qué club explotó Messi como estrella mundial?', '["PSG","Barcelona","Inter Miami","Newell''s"]'::jsonb, 1),
  ('tr03', '¿Cuántos jugadores por equipo están en cancha en un partido oficial 11v11?', '["10","11","12","9"]'::jsonb, 1),
  ('tr04', '¿Qué color de tarjeta expulsa a un jugador?', '["Amarilla","Azul","Roja","Verde"]'::jsonb, 2),
  ('tr05', '¿Quién es conocido como ''O Fenômeno''?', '["Ronaldo Nazário","Ronaldinho","Kaká","Rivaldo"]'::jsonb, 0),
  ('tr06', '¿Dónde se jugó la final del Mundial 2014?', '["Río de Janeiro","São Paulo","Brasilia","Belo Horizonte"]'::jsonb, 0),
  ('tr07', '¿Qué país ganó el Mundial 2010?', '["España","Holanda","Alemania","Uruguay"]'::jsonb, 0),
  ('tr08', '¿Cómo se llama el estadio del Barcelona?', '["Santiago Bernabéu","Camp Nou","San Siro","Old Trafford"]'::jsonb, 1),
  ('tr09', '¿Cuánto dura un tiempo reglamentario (sin alargue)?', '["40 minutos","45 minutos","30 minutos","60 minutos"]'::jsonb, 1),
  ('tr10', '¿Qué selección es conocida como ''La Albiceleste''?', '["Uruguay","Argentina","Chile","Paraguay"]'::jsonb, 1),
  ('tr11', '¿Quién tiene el récord histórico de Balones de Oro (hasta 2023)?', '["Cristiano Ronaldo","Messi","Modrić","Zidane"]'::jsonb, 1),
  ('tr12', '¿Qué club inglés es conocido como ''The Red Devils''?', '["Liverpool","Arsenal","Manchester United","Chelsea"]'::jsonb, 2)
on conflict (id) do update set
  prompt = excluded.prompt,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  active = true;

insert into public.either_or_questions (
  id,
  prompt,
  option_a,
  option_b,
  correct,
  fact_note
)
values
  ('eo01', '¿Quién tiene más Mundiales como jugador?', 'Pelé', 'Maradona', 'A', 'Pelé ganó 3 Mundiales con Brasil.'),
  ('eo02', '¿Qué selección ganó el Mundial 2018?', 'Croacia', 'Francia', 'B', null),
  ('eo03', '¿Dónde nació Lionel Messi?', 'Rosario', 'Buenos Aires', 'A', null),
  ('eo04', '¿Qué mide más en un arco reglamentario: el ancho o la altura?', 'El ancho', 'La altura', 'A', 'El arco mide 7,32 m de ancho y 2,44 m de alto.'),
  ('eo05', '¿Quién marcó el ''Gol del Siglo'' en 1986?', 'Maradona', 'Kempes', 'A', null),
  ('eo06', '¿Qué torneo clubes es la Champions League?', 'Conmebol', 'UEFA', 'B', null),
  ('eo07', '¿Cuántos puntos da una victoria en liga?', '2', '3', 'B', null),
  ('eo08', '¿Qué selección es ''La Roja'' en Europa?', 'España', 'Portugal', 'A', null),
  ('eo09', '¿En qué continente está el Mundial 2026 (sedes)?', 'Solo Europa', 'América del Norte', 'B', null),
  ('eo10', '¿Qué posición suele usar guantes?', 'Arquero', 'Delantero', 'A', null)
on conflict (id) do update set
  prompt = excluded.prompt,
  option_a = excluded.option_a,
  option_b = excluded.option_b,
  correct = excluded.correct,
  fact_note = excluded.fact_note,
  active = true;

commit;
