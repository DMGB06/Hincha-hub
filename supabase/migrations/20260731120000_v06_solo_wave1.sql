begin;

-- ============================================================
-- v0.6 Solo wave 1: 5 minijuegos nuevos (Solo-only)
-- mito_verdad · detective_cifras · fut_anagrama · apodos_cruzados · doble_condicion
-- ============================================================

create table public.content_mito_verdad (
  id text primary key,
  statement text not null,
  correct text not null,
  fact_note text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_mito_verdad_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_mito_verdad_statement_valid
    check (char_length(trim(statement)) between 1 and 500),
  constraint content_mito_verdad_correct_valid check (correct in ('mito', 'verdad'))
);

create table public.content_detective_cifras (
  id text primary key,
  prompt text not null,
  choices jsonb not null,
  correct_index smallint not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_detective_cifras_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_detective_cifras_prompt_valid
    check (char_length(trim(prompt)) between 1 and 500),
  constraint content_detective_cifras_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_detective_cifras_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_detective_cifras_correct_index_valid
    check (correct_index >= 0 and correct_index < 4)
);

create table public.content_fut_anagrama (
  id text primary key,
  answer text not null,
  accepted_aliases jsonb not null default '[]'::jsonb,
  hint text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_fut_anagrama_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_fut_anagrama_answer_valid
    check (char_length(trim(answer)) between 2 and 80),
  constraint content_fut_anagrama_aliases_array
    check (jsonb_typeof(accepted_aliases) = 'array')
);

create table public.content_apodos (
  id text primary key,
  prompt text not null,
  choices jsonb not null,
  correct_index smallint not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_apodos_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_apodos_prompt_valid
    check (char_length(trim(prompt)) between 1 and 500),
  constraint content_apodos_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_apodos_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_apodos_correct_index_valid
    check (correct_index >= 0 and correct_index < 4)
);

create table public.content_doble_condicion (
  id text primary key,
  condition_a text not null,
  condition_b text not null,
  choices jsonb not null,
  correct_index smallint not null,
  explain_note text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_doble_condicion_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_doble_condicion_a_valid
    check (char_length(trim(condition_a)) between 1 and 200),
  constraint content_doble_condicion_b_valid
    check (char_length(trim(condition_b)) between 1 and 200),
  constraint content_doble_condicion_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_doble_condicion_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_doble_condicion_correct_index_valid
    check (correct_index >= 0 and correct_index < 4)
);

create trigger content_mito_verdad_set_updated_at
before update on public.content_mito_verdad
for each row execute function public.set_updated_at();

create trigger content_detective_cifras_set_updated_at
before update on public.content_detective_cifras
for each row execute function public.set_updated_at();

create trigger content_fut_anagrama_set_updated_at
before update on public.content_fut_anagrama
for each row execute function public.set_updated_at();

create trigger content_apodos_set_updated_at
before update on public.content_apodos
for each row execute function public.set_updated_at();

create trigger content_doble_condicion_set_updated_at
before update on public.content_doble_condicion
for each row execute function public.set_updated_at();

alter table public.content_mito_verdad enable row level security;
alter table public.content_detective_cifras enable row level security;
alter table public.content_fut_anagrama enable row level security;
alter table public.content_apodos enable row level security;
alter table public.content_doble_condicion enable row level security;

revoke all on table public.content_mito_verdad from anon, authenticated;
revoke all on table public.content_detective_cifras from anon, authenticated;
revoke all on table public.content_fut_anagrama from anon, authenticated;
revoke all on table public.content_apodos from anon, authenticated;
revoke all on table public.content_doble_condicion from anon, authenticated;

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
  ('mito_verdad', 'Mito o Verdad', '¿Es mito o es verdad del fútbol?', true, false, 40, 8),
  ('detective_cifras', 'Detective de Cifras', 'Encontrá el dato numérico falso', true, false, 45, 6),
  ('fut_anagrama', 'Fut-Anagrama', 'Reordená las letras de un nombre futbolero', true, false, 50, 5),
  ('apodos_cruzados', 'Apodos Cruzados', 'Emparejá el apodo con el club o la selección', true, false, 40, 8),
  ('doble_condicion', 'Doble Condición', 'La única opción que cumple las dos condiciones', true, false, 45, 6)
on conflict (slug) do update set
  name_es = excluded.name_es,
  description_es = excluded.description_es,
  enabled_solo = excluded.enabled_solo,
  enabled_mesa = excluded.enabled_mesa,
  target_duration_sec = excluded.target_duration_sec,
  items_per_session = excluded.items_per_session;

-- ---------- Seeds: Mito o Verdad ----------
insert into public.content_mito_verdad (id, statement, correct, fact_note)
values
  ('mv01', 'Pelé ganó 3 Mundiales con Brasil.', 'verdad', '1958, 1962 y 1970.'),
  ('mv02', 'Maradona ganó 2 Mundiales como jugador.', 'mito', 'Ganó solo el de 1986.'),
  ('mv03', 'El arco reglamentario mide 7,32 m de ancho.', 'verdad', null),
  ('mv04', 'Una victoria en liga siempre otorga 2 puntos.', 'mito', 'Desde los 90s otorga 3 puntos en la mayoría de ligas.'),
  ('mv05', 'Uruguay ganó los Mundiales de 1930 y 1950.', 'verdad', null),
  ('mv06', 'La Copa Libertadores se juega desde 1960.', 'verdad', null),
  ('mv07', 'Messi nunca ganó una Copa América.', 'mito', 'Ganó la de 2021 y la de 2024.'),
  ('mv08', 'El fuera de juego se cobra si el atacante está en su propia mitad.', 'mito', 'No hay offside en el campo propio.'),
  ('mv09', 'Brasil es el país con más Mundiales (5).', 'verdad', null),
  ('mv10', 'El VAR se usó por primera vez en un Mundial en 2014.', 'mito', 'Debutó en Rusia 2018.')
on conflict (id) do update set
  statement = excluded.statement,
  correct = excluded.correct,
  fact_note = excluded.fact_note,
  active = true;

-- ---------- Seeds: Detective de Cifras ----------
insert into public.content_detective_cifras (id, prompt, choices, correct_index)
values
  ('dc01', '¿Cuál de estas cifras es FALSA?', '["Brasil tiene 5 Mundiales","Argentina tiene 3 Mundiales","Italia tiene 4 Mundiales","Alemania tiene 5 Mundiales"]'::jsonb, 3),
  ('dc02', '¿Cuál de estas cifras es FALSA?', '["Un partido reglamentario dura 90 minutos","El alargue oficial son 2 tiempos de 15","Una tarjeta roja dura 2 partidos siempre","Hay 11 jugadores por equipo en cancha"]'::jsonb, 2),
  ('dc03', '¿Cuál de estas cifras es FALSA?', '["Pelé ganó 3 Mundiales","Maradona ganó 1 Mundial","Zidane ganó 2 Mundiales","Ronaldo Nazário ganó 2 Mundiales"]'::jsonb, 2),
  ('dc04', '¿Cuál de estas cifras es FALSA?', '["Qatar 2022: 32 selecciones","Brasil 2014: 32 selecciones","Rusia 2018: 32 selecciones","Sudáfrica 2010: 24 selecciones"]'::jsonb, 3),
  ('dc05', '¿Cuál de estas cifras es FALSA?', '["El arco mide 2,44 m de alto","El arco mide 7,32 m de ancho","El área chica mide 5,5 m desde la línea","El penalti se cobra a 12 metros"]'::jsonb, 3),
  ('dc06', '¿Cuál de estas cifras es FALSA?', '["Uruguay tiene 2 Mundiales","Inglaterra tiene 1 Mundial","Francia tiene 2 Mundiales","España tiene 2 Mundiales"]'::jsonb, 3),
  ('dc07', '¿Cuál de estas cifras es FALSA?', '["Copa América 2021: la ganó Argentina","Libertadores 2023: la ganó Fluminense","Mundial de Clubes 2023: lo ganó Manchester City","Eurocopa 2024: la ganó Francia"]'::jsonb, 3),
  ('dc08', '¿Cuál de estas cifras es FALSA?', '["Hay 4 árbitros de campo en un partido FIFA moderno (con VAR)","Un equipo puede hacer hasta 5 cambios en un partido oficial FIFA","El descanso reglamentario es de 15 minutos","Un mundial masculino se juega cada 4 años"]'::jsonb, 0)
on conflict (id) do update set
  prompt = excluded.prompt,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  active = true;

-- ---------- Seeds: Fut-Anagrama ----------
insert into public.content_fut_anagrama (id, answer, accepted_aliases, hint)
values
  ('fa01', 'Messi', '["leo messi","lionel messi"]'::jsonb, '10 argentino'),
  ('fa02', 'Maradona', '["diego maradona","diego"]'::jsonb, 'El Diego'),
  ('fa03', 'Pelé', '["pele","edson"]'::jsonb, 'O Rei'),
  ('fa04', 'Zidane', '["zinedine zidane","zizou"]'::jsonb, 'Cabezazo en la final 98'),
  ('fa05', 'Ronaldo', '["cristiano","cr7","cristiano ronaldo"]'::jsonb, 'CR7'),
  ('fa06', 'Neymar', '["neymar jr"]'::jsonb, '10 brasileño'),
  ('fa07', 'Suárez', '["luis suarez","luis suárez"]'::jsonb, 'El Pistolero'),
  ('fa08', 'Iniesta', '["andres iniesta","andrés iniesta"]'::jsonb, 'Gol de la final 2010'),
  ('fa09', 'Buffon', '["gianluigi buffon","gigi"]'::jsonb, 'Portero italiano legendario'),
  ('fa10', 'Gallardo', '["marcelo gallardo","muñeco"]'::jsonb, 'Muñeco de River')
on conflict (id) do update set
  answer = excluded.answer,
  accepted_aliases = excluded.accepted_aliases,
  hint = excluded.hint,
  active = true;

-- ---------- Seeds: Apodos Cruzados ----------
insert into public.content_apodos (id, prompt, choices, correct_index)
values
  ('ap01', '¿De quién es el apodo «La Academia»?', '["Racing Club","Boca Juniors","River Plate","Independiente"]'::jsonb, 0),
  ('ap02', '¿De quién es el apodo «Los Xeneizes»?', '["Boca Juniors","San Lorenzo","Vélez","Huracán"]'::jsonb, 0),
  ('ap03', '¿De quién es el apodo «El Millonario»?', '["River Plate","Boca Juniors","Peñarol","Nacional"]'::jsonb, 0),
  ('ap04', '¿De quién es el apodo «La Albiceleste»?', '["Argentina","Uruguay","Chile","Paraguay"]'::jsonb, 0),
  ('ap05', '¿De quién es el apodo «La Celeste»?', '["Uruguay","Argentina","España","Italia"]'::jsonb, 0),
  ('ap06', '¿De quién es el apodo «La Roja» (sudamericana)?', '["Chile","España","Paraguay","Perú"]'::jsonb, 0),
  ('ap07', '¿De quién es el apodo «El Expreso Rojo»?', '["Independiente","River Plate","Flamengo","América de Cali"]'::jsonb, 0),
  ('ap08', '¿De quién es el apodo «Los Cafeteros»?', '["Colombia","Brasil","Ecuador","México"]'::jsonb, 0),
  ('ap09', '¿De quién es el apodo «La Vinotinto»?', '["Venezuela","Chile","Perú","Bolivia"]'::jsonb, 0),
  ('ap10', '¿De quién es el apodo «El Glorioso» (Argentina)?', '["San Lorenzo","Racing","Estudiantes","Newell''s"]'::jsonb, 0)
on conflict (id) do update set
  prompt = excluded.prompt,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  active = true;

-- ---------- Seeds: Doble Condición ----------
insert into public.content_doble_condicion (id, condition_a, condition_b, choices, correct_index, explain_note)
values
  ('db01', 'Campeón del Mundo', 'Confederación CONMEBOL', '["Argentina","España","Alemania","Inglaterra"]'::jsonb, 0, 'Argentina es CONMEBOL y campeona del mundo.'),
  ('db02', 'Campeón del Mundo', 'Confederación UEFA', '["Francia","Brasil","Uruguay","México"]'::jsonb, 0, 'Francia es UEFA y campeona del mundo.'),
  ('db03', 'Ganó una Copa Libertadores', 'Club argentino', '["Boca Juniors","Flamengo","Peñarol","Olimpia"]'::jsonb, 0, 'Boca es argentino y ganó Libertadores.'),
  ('db04', 'Ganó una Champions League', 'Club español', '["Real Madrid","Bayern","Milan","PSG"]'::jsonb, 0, 'Real Madrid es español y tiene varias Champions.'),
  ('db05', 'Selección sudamericana', 'Ganó un Mundial', '["Uruguay","Chile","Colombia","Paraguay"]'::jsonb, 0, 'Uruguay ganó 1930 y 1950.'),
  ('db06', 'Jugador argentino', 'Ganó un Balón de Oro', '["Messi","Maradona","Di María","Agüero"]'::jsonb, 0, 'Messi es el único argentino con Balón de Oro (varios).'),
  ('db07', 'Club brasileño', 'Ganó un Mundial de Clubes FIFA', '["Corinthians","Boca Juniors","Nacional","Colo-Colo"]'::jsonb, 0, 'Corinthians ganó el Mundial de Clubes 2012.'),
  ('db08', 'Selección europea', 'Ganó una Eurocopa', '["España","Brasil","Argentina","México"]'::jsonb, 0, 'España ganó Eurocopas; las otras no son europeas.')
on conflict (id) do update set
  condition_a = excluded.condition_a,
  condition_b = excluded.condition_b,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  explain_note = excluded.explain_note,
  active = true;

commit;
