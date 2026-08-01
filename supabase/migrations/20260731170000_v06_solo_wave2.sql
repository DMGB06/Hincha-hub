begin;

-- ============================================================
-- v0.6 Solo wave 2: 3 minijuegos con mecánica nueva (Solo-only)
-- mas_menos · memoria_flash · quien_soy
-- ============================================================

create table public.content_mas_menos (
  id text primary key,
  prompt text not null,
  value_real numeric not null,
  range_min numeric not null,
  range_max numeric not null,
  unit text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_mas_menos_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_mas_menos_prompt_valid
    check (char_length(trim(prompt)) between 1 and 500),
  constraint content_mas_menos_range_valid check (range_max > range_min),
  constraint content_mas_menos_value_in_range
    check (value_real >= range_min and value_real <= range_max)
);

create table public.content_memoria_flash (
  id text primary key,
  theme text not null,
  shown jsonb not null,
  intruder text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_memoria_flash_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_memoria_flash_theme_valid
    check (char_length(trim(theme)) between 1 and 120),
  constraint content_memoria_flash_shown_array check (jsonb_typeof(shown) = 'array'),
  constraint content_memoria_flash_shown_count check (jsonb_array_length(shown) = 4),
  constraint content_memoria_flash_intruder_valid
    check (char_length(trim(intruder)) between 1 and 120)
);

create table public.content_quien_soy (
  id text primary key,
  clues jsonb not null,
  choices jsonb not null,
  correct_index smallint not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_quien_soy_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_quien_soy_clues_array check (jsonb_typeof(clues) = 'array'),
  constraint content_quien_soy_clues_count check (jsonb_array_length(clues) = 3),
  constraint content_quien_soy_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_quien_soy_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_quien_soy_correct_index_valid
    check (correct_index >= 0 and correct_index < 4)
);

create trigger content_mas_menos_set_updated_at
before update on public.content_mas_menos
for each row execute function public.set_updated_at();

create trigger content_memoria_flash_set_updated_at
before update on public.content_memoria_flash
for each row execute function public.set_updated_at();

create trigger content_quien_soy_set_updated_at
before update on public.content_quien_soy
for each row execute function public.set_updated_at();

alter table public.content_mas_menos enable row level security;
alter table public.content_memoria_flash enable row level security;
alter table public.content_quien_soy enable row level security;

revoke all on table public.content_mas_menos from anon, authenticated;
revoke all on table public.content_memoria_flash from anon, authenticated;
revoke all on table public.content_quien_soy from anon, authenticated;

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
  ('mas_menos', 'Más o Menos', 'Adiviná la cifra exacta con el slider', true, false, 45, 3),
  ('memoria_flash', 'Memoria Flash', 'Memorizá la lista y encontrá el intruso', true, false, 60, 3),
  ('quien_soy', '¿Quién Soy?', 'Adiviná con la menor cantidad de pistas', true, false, 60, 4)
on conflict (slug) do update set
  name_es = excluded.name_es,
  description_es = excluded.description_es,
  enabled_solo = excluded.enabled_solo,
  enabled_mesa = excluded.enabled_mesa,
  target_duration_sec = excluded.target_duration_sec,
  items_per_session = excluded.items_per_session;

-- ---------- Seeds: Más o Menos ----------
insert into public.content_mas_menos (id, prompt, value_real, range_min, range_max, unit)
values
  ('mm01', '¿Cuántos goles metió Argentina en todo Qatar 2022 (sin contar penales de definición)?', 15, 5, 30, 'goles'),
  ('mm02', '¿En qué año se jugó el primer Mundial?', 1930, 1900, 1950, 'año'),
  ('mm03', '¿Cuántos Mundiales tiene Brasil?', 5, 0, 10, 'títulos'),
  ('mm04', '¿Cuántos equipos juegan la fase de grupos de la Libertadores?', 32, 10, 50, 'equipos'),
  ('mm05', '¿Cuántos minutos dura un partido reglamentario (sin descuento)?', 90, 60, 120, 'minutos'),
  ('mm06', '¿Cuántas Copas América ganó Uruguay?', 15, 5, 20, 'títulos'),
  ('mm07', '¿A cuántos metros del arco se patea un penal?', 11, 5, 20, 'metros'),
  ('mm08', '¿Cuántos jugadores hay en cancha sumando los dos equipos?', 22, 10, 30, 'jugadores'),
  ('mm09', '¿Cuántas selecciones jugarán el Mundial 2026?', 48, 20, 64, 'selecciones'),
  ('mm10', '¿Cuántos Balones de Oro ganó Messi (hasta 2024)?', 8, 0, 15, 'balones')
on conflict (id) do update set
  prompt = excluded.prompt,
  value_real = excluded.value_real,
  range_min = excluded.range_min,
  range_max = excluded.range_max,
  unit = excluded.unit,
  active = true;

-- ---------- Seeds: Memoria Flash ----------
insert into public.content_memoria_flash (id, theme, shown, intruder)
values
  ('mf01', 'Campeones del mundo', '["Brasil","Alemania","Italia","Uruguay"]'::jsonb, 'Países Bajos'),
  ('mf02', 'Clubes argentinos', '["River","Boca","Racing","San Lorenzo"]'::jsonb, 'Peñarol'),
  ('mf03', 'Arqueros históricos', '["Buffon","Casillas","Neuer","Higuita"]'::jsonb, 'Dibu Martínez'),
  ('mf04', 'Apodos de selecciones', '["La Albiceleste","La Celeste","El Tri","La Vinotinto"]'::jsonb, 'Los Cafeteros'),
  ('mf05', 'Torneos con equipos sudamericanos', '["Libertadores","Copa América","Mundial","Sudamericana"]'::jsonb, 'Eurocopa'),
  ('mf06', 'Ídolos brasileños', '["Pelé","Ronaldinho","Kaká","Rivaldo"]'::jsonb, 'Romário'),
  ('mf07', 'Clubes europeos', '["Real Madrid","Bayern","Milan","Ajax"]'::jsonb, 'Chelsea'),
  ('mf08', 'Dieces históricos', '["Maradona","Messi","Riquelme","Zico"]'::jsonb, 'Ronaldinho')
on conflict (id) do update set
  theme = excluded.theme,
  shown = excluded.shown,
  intruder = excluded.intruder,
  active = true;

-- ---------- Seeds: ¿Quién Soy? ----------
insert into public.content_quien_soy (id, clues, choices, correct_index)
values
  ('qs01', '["Debuté profesionalmente en el Barcelona","Nací en Rosario y soy zurdo","Levanté la Copa del Mundo en Qatar 2022"]'::jsonb, '["Messi","Di María","Mascherano","Agüero"]'::jsonb, 0),
  ('qs02', '["Jugué en el Napoli en los 80","Hice un gol con la mano en un Mundial","Fui capitán campeón en México 86"]'::jsonb, '["Maradona","Kempes","Caniggia","Batistuta"]'::jsonb, 0),
  ('qs03', '["Debuté en el Santos a los 15 años","Gané tres Mundiales","Me dicen O Rei"]'::jsonb, '["Pelé","Garrincha","Zico","Romário"]'::jsonb, 0),
  ('qs04', '["Debuté en el Sporting de Lisboa","Gané cinco Champions League","Me dicen CR7"]'::jsonb, '["Cristiano Ronaldo","Figo","Eusebio","Pepe"]'::jsonb, 0),
  ('qs05', '["Jugué en los dos clubes de Milán y en los dos grandes de España","Gané dos Mundiales con Brasil","Me dicen El Fenómeno"]'::jsonb, '["Ronaldo Nazário","Ronaldinho","Adriano","Robinho"]'::jsonb, 0),
  ('qs06', '["Atajé muchos años en Inglaterra","Fui figura en los penales de Qatar 2022","Soy el arquero de la Scaloneta"]'::jsonb, '["Dibu Martínez","Armani","Rulli","Romero"]'::jsonb, 0),
  ('qs07', '["Salí del Santos como joya","Me transfirieron por más de 200 millones de euros","Soy el 10 de Brasil"]'::jsonb, '["Neymar","Vinicius","Rodrygo","Casemiro"]'::jsonb, 0),
  ('qs08', '["Fui el goleador del Mundial 2014","Jugué en Real Madrid y Bayern","Soy el 10 de Colombia"]'::jsonb, '["James Rodríguez","Falcao","Cuadrado","Ospina"]'::jsonb, 0)
on conflict (id) do update set
  clues = excluded.clues,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  active = true;

commit;
