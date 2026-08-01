begin;

-- ============================================================
-- v0.7 Solo wave 4: 5 minijuegos nuevos (cierra en 20)
-- decada_loca · var_mental · juez_linea · ataja_penal · golazo_exacto
-- (lo_que_dice_tribuna pospuesto → reemplazado por var_mental)
-- ============================================================

create table public.content_decada_loca (
  id text primary key,
  prompt text not null,
  choices jsonb not null,
  correct_index smallint not null,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_decada_loca_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_decada_loca_prompt_valid
    check (char_length(trim(prompt)) between 1 and 400),
  constraint content_decada_loca_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_decada_loca_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_decada_loca_correct_index_valid
    check (correct_index >= 0 and correct_index < 4),
  constraint content_decada_loca_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create table public.content_var_mental (
  id text primary key,
  prompt text not null,
  correct text not null,
  fact_note text,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_var_mental_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_var_mental_prompt_valid
    check (char_length(trim(prompt)) between 1 and 500),
  constraint content_var_mental_correct_valid check (correct in ('valido', 'anulado')),
  constraint content_var_mental_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create table public.content_juez_linea (
  id text primary key,
  prompt text not null,
  scene jsonb not null,
  choices jsonb not null,
  correct_index smallint not null,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_juez_linea_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_juez_linea_prompt_valid
    check (char_length(trim(prompt)) between 1 and 300),
  constraint content_juez_linea_scene_object check (jsonb_typeof(scene) = 'object'),
  constraint content_juez_linea_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_juez_linea_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_juez_linea_correct_index_valid
    check (correct_index >= 0 and correct_index < 4),
  constraint content_juez_linea_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create table public.content_ataja_penal (
  id text primary key,
  correct_zone smallint not null,
  window_ms integer not null,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_ataja_penal_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_ataja_penal_zone_valid check (correct_zone >= 0 and correct_zone < 6),
  constraint content_ataja_penal_window_valid check (window_ms between 600 and 4000),
  constraint content_ataja_penal_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create table public.content_golazo_exacto (
  id text primary key,
  target smallint not null,
  sweet_width smallint not null,
  cycle_ms integer not null,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_golazo_exacto_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_golazo_exacto_target_valid check (target between 0 and 100),
  constraint content_golazo_exacto_sweet_valid check (sweet_width between 4 and 40),
  constraint content_golazo_exacto_cycle_valid check (cycle_ms between 600 and 4000),
  constraint content_golazo_exacto_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create trigger content_decada_loca_set_updated_at
before update on public.content_decada_loca
for each row execute function public.set_updated_at();

create trigger content_var_mental_set_updated_at
before update on public.content_var_mental
for each row execute function public.set_updated_at();

create trigger content_juez_linea_set_updated_at
before update on public.content_juez_linea
for each row execute function public.set_updated_at();

create trigger content_ataja_penal_set_updated_at
before update on public.content_ataja_penal
for each row execute function public.set_updated_at();

create trigger content_golazo_exacto_set_updated_at
before update on public.content_golazo_exacto
for each row execute function public.set_updated_at();

alter table public.content_decada_loca enable row level security;
alter table public.content_var_mental enable row level security;
alter table public.content_juez_linea enable row level security;
alter table public.content_ataja_penal enable row level security;
alter table public.content_golazo_exacto enable row level security;

revoke all on table public.content_decada_loca from anon, authenticated;
revoke all on table public.content_var_mental from anon, authenticated;
revoke all on table public.content_juez_linea from anon, authenticated;
revoke all on table public.content_ataja_penal from anon, authenticated;
revoke all on table public.content_golazo_exacto from anon, authenticated;

insert into public.games (
  slug, name_es, description_es, enabled_solo, enabled_mesa,
  target_duration_sec, items_per_session
)
values
  ('decada_loca', 'Década Loca', '¿En qué década pasó?', true, false, 40, 8),
  ('var_mental', 'VAR Mental', '¿Gol válido o anulado?', true, false, 40, 8),
  ('juez_linea', 'Juez de Línea', 'Fallá offside o jugada válida sobre el diagrama', true, false, 50, 6),
  ('ataja_penal', 'Atajá el Penal', 'Tocá la zona correcta a tiempo', true, false, 45, 6),
  ('golazo_exacto', 'Golazo Exacto', 'Frená la barra en el punto dulce', true, false, 45, 5)
on conflict (slug) do update set
  name_es = excluded.name_es,
  description_es = excluded.description_es,
  enabled_solo = excluded.enabled_solo,
  enabled_mesa = excluded.enabled_mesa,
  target_duration_sec = excluded.target_duration_sec,
  items_per_session = excluded.items_per_session;

-- ---------- Década Loca ----------
insert into public.content_decada_loca (id, prompt, choices, correct_index, difficulty)
values
  ('dl01', '¿En qué década se jugó el primer Mundial?', '["1920s","1930s","1940s","1950s"]'::jsonb, 1, 'facil'),
  ('dl02', '¿En qué década ganó Argentina su primer Mundial?', '["1960s","1970s","1980s","1990s"]'::jsonb, 1, 'facil'),
  ('dl03', '¿En qué década debutó el VAR en un Mundial?', '["2000s","2010s","2020s","1990s"]'::jsonb, 1, 'facil'),
  ('dl04', '¿En qué década ganó Maradona el Mundial con Argentina?', '["1970s","1980s","1990s","2000s"]'::jsonb, 1, 'facil'),
  ('dl05', '¿En qué década Brasil ganó su quinto Mundial?', '["1990s","2000s","2010s","1980s"]'::jsonb, 1, 'facil'),
  ('dl06', '¿En qué década se fundó el FC Barcelona?', '["1880s","1890s","1900s","1910s"]'::jsonb, 1, 'facil'),
  ('dl07', '¿En qué década Messi debutó en Primera con el Barcelona?', '["1990s","2000s","2010s","2020s"]'::jsonb, 1, 'facil'),
  ('dl08', '¿En qué década se jugó el Mundial de Qatar?', '["2000s","2010s","2020s","1990s"]'::jsonb, 2, 'facil'),
  ('dl09', '¿En qué década nació la Copa Libertadores?', '["1950s","1960s","1970s","1980s"]'::jsonb, 1, 'medio'),
  ('dl10', '¿En qué década Cruyff ganó su primer Balón de Oro?', '["1960s","1970s","1980s","1990s"]'::jsonb, 1, 'medio'),
  ('dl11', '¿En qué década el Real Madrid ganó 5 Champions seguidas (época europea)?', '["1950s","1960s","1970s","1980s"]'::jsonb, 0, 'medio'),
  ('dl12', '¿En qué década se introdujo el sistema de 3 puntos por victoria en la mayoría de ligas?', '["1970s","1980s","1990s","2000s"]'::jsonb, 2, 'medio'),
  ('dl13', '¿En qué década Pelé jugó su último Mundial?', '["1960s","1970s","1980s","1950s"]'::jsonb, 1, 'medio'),
  ('dl14', '¿En qué década Boca ganó la Intercontinental ante el Milan?', '["1990s","2000s","2010s","1980s"]'::jsonb, 1, 'medio'),
  ('dl15', '¿En qué década Zidane cabeceó el doblete en la final del Mundial?', '["1980s","1990s","2000s","2010s"]'::jsonb, 1, 'medio'),
  ('dl16', '¿En qué década se jugó el «Maracanazo»?', '["1930s","1940s","1950s","1960s"]'::jsonb, 2, 'medio'),
  ('dl17', '¿En qué década Di Stéfano ganó su primer Balón de Oro?', '["1940s","1950s","1960s","1970s"]'::jsonb, 1, 'dificil'),
  ('dl18', '¿En qué década se fundó Independiente de Avellaneda?', '["1900s","1910s","1920s","1890s"]'::jsonb, 0, 'dificil'),
  ('dl19', '¿En qué década Uruguay ganó su segundo Mundial?', '["1930s","1940s","1950s","1960s"]'::jsonb, 2, 'dificil'),
  ('dl20', '¿En qué década se jugó la final «Hand of God» de Maradona?', '["1970s","1980s","1990s","2000s"]'::jsonb, 1, 'dificil'),
  ('dl21', '¿En qué década se inauguró el estadio Maracaná?', '["1940s","1950s","1960s","1930s"]'::jsonb, 1, 'dificil'),
  ('dl22', '¿En qué década el Ajax de Cruyff ganó 3 Champions seguidas?', '["1960s","1970s","1980s","1990s"]'::jsonb, 1, 'dificil'),
  ('dl23', '¿En qué década nació la Premier League inglesa?', '["1980s","1990s","2000s","1970s"]'::jsonb, 1, 'dificil'),
  ('dl24', '¿En qué década se jugó el primer Mundial femenino FIFA?', '["1980s","1990s","2000s","2010s"]'::jsonb, 1, 'dificil')
on conflict (id) do update set
  prompt = excluded.prompt, choices = excluded.choices,
  correct_index = excluded.correct_index, difficulty = excluded.difficulty, active = true;

-- ---------- VAR Mental ----------
insert into public.content_var_mental (id, prompt, correct, fact_note, difficulty)
values
  ('vm01', 'El atacante toca el balón claramente con la mano y lo mete al arco.', 'anulado', 'Mano deliberada / tip-in con la mano anula el gol.', 'facil'),
  ('vm02', 'El delantero está en posición adelantada al recibir el pase y define.', 'anulado', 'Offside activo anula la jugada.', 'facil'),
  ('vm03', 'El arquero detiene el balón con las manos dentro del área propia.', 'valido', 'Acción reglamentaria del arquero.', 'facil'),
  ('vm04', 'Un defensor despeja y el balón entra en su propio arco sin falta previa.', 'valido', 'Autogol válido si no hay infracción.', 'facil'),
  ('vm05', 'El árbitro había marcado falta a favor del atacante justo antes del remate al arco.', 'anulado', 'Si el juego estaba parado, el gol no vale.', 'facil'),
  ('vm06', 'El balón cruza completamente la línea de gol y el juez lo valida.', 'valido', 'Gol reglamentario.', 'facil'),
  ('vm07', 'El atacante empuja claramente al defensor con las manos para definir solo.', 'anulado', 'Falta del atacante anula.', 'facil'),
  ('vm08', 'El delantero recibe de un compañero estando en línea con el penúltimo rival.', 'valido', 'En línea no es offside.', 'facil'),
  ('vm09', 'El atacante en offside no toca el balón, pero estorba la visión del arquero en el remate.', 'anulado', 'Interferencia en offside anula.', 'medio'),
  ('vm10', 'El balón pica en el brazo de un defensor pegado al cuerpo, sin movimiento hacia el balón, y sigue el ataque.', 'valido', 'Mano accidental del defensor no siempre es falta.', 'medio'),
  ('vm11', 'Tras un tiro libre, un atacante en offside recibe de rebote involuntario en un rival.', 'valido', 'Rebote en rival «juega» al atacante.', 'medio'),
  ('vm12', 'El arquero sale del área y toma el balón con la mano para frenar un contraataque.', 'anulado', 'Mano fuera del área = falta (y posible roja).', 'medio'),
  ('vm13', 'Un jugador en offside corre hacia el balón pero un compañero en posición legal lo define solo, sin que el adelantado interfiera.', 'valido', 'Sin interferencia, el offside pasivo no anula.', 'medio'),
  ('vm14', 'El delantero se saca la camiseta celebrando un gol reglamentario.', 'valido', 'El gol vale; la celebración puede ser amarilla.', 'medio'),
  ('vm15', 'En un córner, el balón entra directo al arco sin que lo toque nadie más.', 'valido', 'Gol olímpico es válido.', 'medio'),
  ('vm16', 'Un atacante en offside recibe un pase hacia atrás de un compañero que estaba más adelantado.', 'valido', 'Pase hacia atrás desde posición más adelantada no genera offside.', 'medio'),
  ('vm17', 'El balón toca levemente el hombro (no el brazo) del atacante y entra.', 'valido', 'Hombro no es mano.', 'dificil'),
  ('vm18', 'En la tanda de penales, el arquero se adelanta claramente antes del remate y ataja; el árbitro lo deja seguir.', 'anulado', 'Si el arquero se adelanta y ataja, se debe repetir el penal.', 'dificil'),
  ('vm19', 'Un defensor en el área corta un pase con el brazo extendido hacia el costado (no natural).', 'anulado', 'Mano no natural en el área = penal.', 'dificil'),
  ('vm20', 'El atacante está en offside al momento del pase, pero el balón primero lo desvía un compañero en posición legal que lo deja a propósito.', 'anulado', 'Si el compañero «juega» el balón deliberadamente, se reevalúa; si es un desvío intencional hacia el adelantado, suele anularse como offside.', 'dificil'),
  ('vm21', 'El delantero cae dentro del área por contacto mínimo sin pérdida clara de posesión; el árbitro cobra penal.', 'anulado', 'Sin falta clara no hay penal; el «contacto mínimo» no alcanza.', 'dificil'),
  ('vm22', 'Tras un saque de meta, el arquero le da al compañero dentro del área y este se la devuelve con el pie; el arquero la toma con la mano.', 'anulado', 'No puede tomar con la mano un pase deliberado con el pie de un compañero.', 'dificil'),
  ('vm23', 'El balón está casi entero sobre la línea de gol pero una parte mínima sigue en el campo; el juez cobra gol.', 'anulado', 'Tiene que cruzar completamente.', 'dificil'),
  ('vm24', 'Un jugador entra desde el banco a celebrar un gol válido y toca el balón en el área rival antes del reinicio.', 'valido', 'El gol ya valió; la infracción se sanciona después (posible amarilla), no anula el tanto.', 'dificil')
on conflict (id) do update set
  prompt = excluded.prompt, correct = excluded.correct,
  fact_note = excluded.fact_note, difficulty = excluded.difficulty, active = true;

-- ---------- Juez de Línea ----------
-- Coordenadas 0-100; ataque hacia attackDir. Línea de offside ≈ x del defensor.
insert into public.content_juez_linea (id, prompt, scene, choices, correct_index, difficulty)
values
  ('jl01', 'El pase va al atacante. ¿Cómo fallás?',
   '{"ball":{"x":40,"y":50},"attacker":{"x":72,"y":45},"defender":{"x":60,"y":50},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Falta del defensor","Saque de meta"]'::jsonb, 0, 'facil'),
  ('jl02', 'El pase va al atacante. ¿Cómo fallás?',
   '{"ball":{"x":35,"y":55},"attacker":{"x":58,"y":48},"defender":{"x":62,"y":50},"attackDir":"right"}'::jsonb,
   '["Jugada válida","Offside","Penal","Tiro de esquina"]'::jsonb, 0, 'facil'),
  ('jl03', 'El pase va al atacante (ataque a la izquierda). ¿Cómo fallás?',
   '{"ball":{"x":60,"y":50},"attacker":{"x":25,"y":48},"defender":{"x":40,"y":50},"attackDir":"left"}'::jsonb,
   '["Offside","Jugada válida","Mano","Fuera de juego del defensor"]'::jsonb, 0, 'facil'),
  ('jl04', 'El pase va al atacante. ¿Cómo fallás?',
   '{"ball":{"x":30,"y":40},"attacker":{"x":50,"y":42},"defender":{"x":55,"y":50},"attackDir":"right"}'::jsonb,
   '["Jugada válida","Offside","Falta","Penal"]'::jsonb, 0, 'facil'),
  ('jl05', 'El atacante y el defensor están alineados. ¿Cómo fallás?',
   '{"ball":{"x":38,"y":50},"attacker":{"x":65,"y":48},"defender":{"x":65,"y":55},"attackDir":"right"}'::jsonb,
   '["Jugada válida","Offside","Penal","Saque de banda"]'::jsonb, 0, 'facil'),
  ('jl06', 'Ataque a la izquierda; el atacante está claramente adelantado. ¿Cómo fallás?',
   '{"ball":{"x":55,"y":45},"attacker":{"x":20,"y":50},"defender":{"x":35,"y":48},"attackDir":"left"}'::jsonb,
   '["Offside","Jugada válida","Falta","Autogol"]'::jsonb, 0, 'facil'),
  ('jl07', 'El atacante está apenas detrás de la línea del defensor. ¿Cómo fallás?',
   '{"ball":{"x":42,"y":52},"attacker":{"x":63,"y":50},"defender":{"x":66,"y":48},"attackDir":"right"}'::jsonb,
   '["Jugada válida","Offside","Mano","Penal"]'::jsonb, 0, 'facil'),
  ('jl08', 'Ataque a la derecha; el atacante está muy adelantado. ¿Cómo fallás?',
   '{"ball":{"x":28,"y":50},"attacker":{"x":80,"y":50},"defender":{"x":55,"y":50},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Tiro libre","Córner"]'::jsonb, 0, 'facil'),
  ('jl09', 'Duelo cerrado: el atacante apenas pasa la línea. ¿Cómo fallás?',
   '{"ball":{"x":44,"y":48},"attacker":{"x":68,"y":47},"defender":{"x":66,"y":52},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Falta","Penal"]'::jsonb, 0, 'medio'),
  ('jl10', 'Ataque a la izquierda; el atacante queda un pelo atrás. ¿Cómo fallás?',
   '{"ball":{"x":58,"y":50},"attacker":{"x":36,"y":49},"defender":{"x":34,"y":52},"attackDir":"left"}'::jsonb,
   '["Jugada válida","Offside","Mano","Saque de meta"]'::jsonb, 0, 'medio'),
  ('jl11', 'El defensor está muy atrás; el atacante mucho más adelante. ¿Cómo fallás?',
   '{"ball":{"x":25,"y":55},"attacker":{"x":75,"y":40},"defender":{"x":48,"y":55},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Fuera de banda","Penal"]'::jsonb, 0, 'medio'),
  ('jl12', 'Ataque a la izquierda; ambos casi alineados, atacante apenas legal. ¿Cómo fallás?',
   '{"ball":{"x":62,"y":45},"attacker":{"x":39,"y":48},"defender":{"x":37,"y":50},"attackDir":"left"}'::jsonb,
   '["Jugada válida","Offside","Falta","Córner"]'::jsonb, 0, 'medio'),
  ('jl13', 'El balón va al espacio; el atacante arranca desde posición adelantada. ¿Cómo fallás?',
   '{"ball":{"x":50,"y":50},"attacker":{"x":70,"y":55},"defender":{"x":60,"y":45},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Mano","Tiro libre"]'::jsonb, 0, 'medio'),
  ('jl14', 'Ataque a la derecha; el atacante recibe detrás de la línea. ¿Cómo fallás?',
   '{"ball":{"x":33,"y":42},"attacker":{"x":57,"y":50},"defender":{"x":61,"y":48},"attackDir":"right"}'::jsonb,
   '["Jugada válida","Offside","Penal","Saque de banda"]'::jsonb, 0, 'medio'),
  ('jl15', 'Ataque a la izquierda; adelanto claro del delantero. ¿Cómo fallás?',
   '{"ball":{"x":70,"y":50},"attacker":{"x":22,"y":40},"defender":{"x":42,"y":55},"attackDir":"left"}'::jsonb,
   '["Offside","Jugada válida","Falta","Autogol"]'::jsonb, 0, 'medio'),
  ('jl16', 'Posición límite a favor del atacante. ¿Cómo fallás?',
   '{"ball":{"x":40,"y":50},"attacker":{"x":64,"y":50},"defender":{"x":65,"y":50},"attackDir":"right"}'::jsonb,
   '["Jugada válida","Offside","Mano","Penal"]'::jsonb, 0, 'medio'),
  ('jl17', 'Ataque a la derecha; el hombro del atacante pasa la línea. ¿Cómo fallás?',
   '{"ball":{"x":45,"y":48},"attacker":{"x":69,"y":46},"defender":{"x":67,"y":52},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Falta","Córner"]'::jsonb, 0, 'dificil'),
  ('jl18', 'Ataque a la izquierda; solo el talón del atacante está adelantado. ¿Cómo fallás?',
   '{"ball":{"x":55,"y":50},"attacker":{"x":33,"y":48},"defender":{"x":34,"y":50},"attackDir":"left"}'::jsonb,
   '["Jugada válida","Offside","Penal","Saque de meta"]'::jsonb, 0, 'dificil'),
  ('jl19', 'El defensor más atrasado está casi en el medio; el atacante lo supera por mucho. ¿Cómo fallás?',
   '{"ball":{"x":20,"y":55},"attacker":{"x":78,"y":45},"defender":{"x":50,"y":50},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Mano","Tiro libre"]'::jsonb, 0, 'dificil'),
  ('jl20', 'Ataque a la izquierda; el atacante queda legal por un pelo. ¿Cómo fallás?',
   '{"ball":{"x":65,"y":42},"attacker":{"x":38,"y":50},"defender":{"x":36,"y":48},"attackDir":"left"}'::jsonb,
   '["Jugada válida","Offside","Falta","Córner"]'::jsonb, 0, 'dificil'),
  ('jl21', 'Doble duda: atacante apenas adelantado a la derecha. ¿Cómo fallás?',
   '{"ball":{"x":48,"y":50},"attacker":{"x":71,"y":52},"defender":{"x":69,"y":48},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Penal","Saque de banda"]'::jsonb, 0, 'dificil'),
  ('jl22', 'Ataque a la izquierda; alineados al milímetro. ¿Cómo fallás?',
   '{"ball":{"x":60,"y":50},"attacker":{"x":40,"y":45},"defender":{"x":40,"y":55},"attackDir":"left"}'::jsonb,
   '["Jugada válida","Offside","Mano","Autogol"]'::jsonb, 0, 'dificil'),
  ('jl23', 'El atacante arranca desde muy adelante con el defensor retrasado. ¿Cómo fallás?',
   '{"ball":{"x":32,"y":48},"attacker":{"x":74,"y":50},"defender":{"x":52,"y":50},"attackDir":"right"}'::jsonb,
   '["Offside","Jugada válida","Falta","Tiro libre"]'::jsonb, 0, 'dificil'),
  ('jl24', 'Ataque a la izquierda; el atacante está claramente legal. ¿Cómo fallás?',
   '{"ball":{"x":50,"y":55},"attacker":{"x":42,"y":50},"defender":{"x":30,"y":48},"attackDir":"left"}'::jsonb,
   '["Jugada válida","Offside","Penal","Córner"]'::jsonb, 0, 'dificil')
on conflict (id) do update set
  prompt = excluded.prompt, scene = excluded.scene, choices = excluded.choices,
  correct_index = excluded.correct_index, difficulty = excluded.difficulty, active = true;

-- ---------- Atajá el Penal (zonas 0-5; ventanas más cortas en difícil) ----------
insert into public.content_ataja_penal (id, correct_zone, window_ms, difficulty)
values
  ('ap01', 0, 2000, 'facil'), ('ap02', 1, 2000, 'facil'),
  ('ap03', 2, 2000, 'facil'), ('ap04', 3, 2000, 'facil'),
  ('ap05', 4, 1900, 'facil'), ('ap06', 5, 1900, 'facil'),
  ('ap07', 1, 1800, 'facil'), ('ap08', 4, 1800, 'facil'),
  ('ap09', 0, 1400, 'medio'), ('ap10', 2, 1400, 'medio'),
  ('ap11', 3, 1400, 'medio'), ('ap12', 5, 1400, 'medio'),
  ('ap13', 1, 1300, 'medio'), ('ap14', 4, 1300, 'medio'),
  ('ap15', 2, 1200, 'medio'), ('ap16', 0, 1200, 'medio'),
  ('ap17', 5, 1000, 'dificil'), ('ap18', 1, 1000, 'dificil'),
  ('ap19', 3, 950, 'dificil'), ('ap20', 2, 950, 'dificil'),
  ('ap21', 4, 900, 'dificil'), ('ap22', 0, 900, 'dificil'),
  ('ap23', 5, 850, 'dificil'), ('ap24', 3, 850, 'dificil')
on conflict (id) do update set
  correct_zone = excluded.correct_zone, window_ms = excluded.window_ms,
  difficulty = excluded.difficulty, active = true;

-- ---------- Golazo Exacto ----------
insert into public.content_golazo_exacto (id, target, sweet_width, cycle_ms, difficulty)
values
  ('ge01', 50, 24, 2000, 'facil'), ('ge02', 40, 24, 2000, 'facil'),
  ('ge03', 60, 22, 1900, 'facil'), ('ge04', 35, 22, 1900, 'facil'),
  ('ge05', 70, 24, 2000, 'facil'), ('ge06', 45, 22, 1800, 'facil'),
  ('ge07', 55, 24, 1800, 'facil'), ('ge08', 30, 22, 1800, 'facil'),
  ('ge09', 50, 16, 1500, 'medio'), ('ge10', 65, 16, 1500, 'medio'),
  ('ge11', 35, 14, 1400, 'medio'), ('ge12', 55, 14, 1400, 'medio'),
  ('ge13', 75, 16, 1450, 'medio'), ('ge14', 25, 14, 1450, 'medio'),
  ('ge15', 48, 14, 1350, 'medio'), ('ge16', 62, 16, 1350, 'medio'),
  ('ge17', 50, 10, 1100, 'dificil'), ('ge18', 70, 10, 1100, 'dificil'),
  ('ge19', 30, 8, 1000, 'dificil'), ('ge20', 55, 8, 1000, 'dificil'),
  ('ge21', 80, 10, 1050, 'dificil'), ('ge22', 20, 8, 950, 'dificil'),
  ('ge23', 45, 8, 950, 'dificil'), ('ge24', 60, 10, 900, 'dificil')
on conflict (id) do update set
  target = excluded.target, sweet_width = excluded.sweet_width,
  cycle_ms = excluded.cycle_ms, difficulty = excluded.difficulty, active = true;

commit;
