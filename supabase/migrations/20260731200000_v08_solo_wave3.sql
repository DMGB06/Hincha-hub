begin;

-- ============================================================
-- v0.7 Solo wave 3: 4 minijuegos nuevos (Solo-only)
-- cadena_tactica · camiseta_codigo · leeme_formacion · rankea_racha
-- Todas las tablas nacen con difficulty (facil|medio|dificil).
-- ============================================================

create table public.content_cadena_tactica (
  id text primary key,
  prompt text not null,
  links jsonb not null,
  choices jsonb not null,
  correct_index smallint not null,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_cadena_tactica_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_cadena_tactica_prompt_valid
    check (char_length(trim(prompt)) between 1 and 200),
  constraint content_cadena_tactica_links_array check (jsonb_typeof(links) = 'array'),
  constraint content_cadena_tactica_links_count
    check (jsonb_array_length(links) between 3 and 5),
  constraint content_cadena_tactica_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_cadena_tactica_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_cadena_tactica_correct_index_valid
    check (correct_index >= 0 and correct_index < 4),
  constraint content_cadena_tactica_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create table public.content_camiseta_codigo (
  id text primary key,
  pattern text not null,
  colors jsonb not null,
  hint text,
  choices jsonb not null,
  correct_index smallint not null,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_camiseta_codigo_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_camiseta_codigo_pattern_valid
    check (pattern in ('solid', 'stripes', 'hoops', 'sash', 'band', 'halves')),
  constraint content_camiseta_codigo_colors_array check (jsonb_typeof(colors) = 'array'),
  constraint content_camiseta_codigo_colors_count
    check (jsonb_array_length(colors) between 1 and 3),
  constraint content_camiseta_codigo_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_camiseta_codigo_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_camiseta_codigo_correct_index_valid
    check (correct_index >= 0 and correct_index < 4),
  constraint content_camiseta_codigo_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create table public.content_leeme_formacion (
  id text primary key,
  lines jsonb not null,
  choices jsonb not null,
  correct_index smallint not null,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_leeme_formacion_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_leeme_formacion_lines_array check (jsonb_typeof(lines) = 'array'),
  constraint content_leeme_formacion_lines_count
    check (jsonb_array_length(lines) between 2 and 5),
  constraint content_leeme_formacion_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_leeme_formacion_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_leeme_formacion_correct_index_valid
    check (correct_index >= 0 and correct_index < 4),
  constraint content_leeme_formacion_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create table public.content_rankea_racha (
  id text primary key,
  prompt text not null,
  entries jsonb not null,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_rankea_racha_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_rankea_racha_prompt_valid
    check (char_length(trim(prompt)) between 1 and 200),
  constraint content_rankea_racha_entries_array check (jsonb_typeof(entries) = 'array'),
  constraint content_rankea_racha_entries_count check (jsonb_array_length(entries) = 4),
  constraint content_rankea_racha_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create trigger content_cadena_tactica_set_updated_at
before update on public.content_cadena_tactica
for each row execute function public.set_updated_at();

create trigger content_camiseta_codigo_set_updated_at
before update on public.content_camiseta_codigo
for each row execute function public.set_updated_at();

create trigger content_leeme_formacion_set_updated_at
before update on public.content_leeme_formacion
for each row execute function public.set_updated_at();

create trigger content_rankea_racha_set_updated_at
before update on public.content_rankea_racha
for each row execute function public.set_updated_at();

alter table public.content_cadena_tactica enable row level security;
alter table public.content_camiseta_codigo enable row level security;
alter table public.content_leeme_formacion enable row level security;
alter table public.content_rankea_racha enable row level security;

revoke all on table public.content_cadena_tactica from anon, authenticated;
revoke all on table public.content_camiseta_codigo from anon, authenticated;
revoke all on table public.content_leeme_formacion from anon, authenticated;
revoke all on table public.content_rankea_racha from anon, authenticated;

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
  ('cadena_tactica', 'Cadena Táctica', 'Completá el eslabón que falta en la cadena', true, false, 45, 6),
  ('camiseta_codigo', 'Camiseta en Código', 'Reconocé al equipo solo por los colores', true, false, 45, 6),
  ('leeme_formacion', 'Léeme la Formación', 'Leé la formación táctica en la cancha', true, false, 40, 6),
  ('rankea_racha', 'Rankeá la Racha', 'Ordená los 4 ítems de menor a mayor', true, false, 75, 4)
on conflict (slug) do update set
  name_es = excluded.name_es,
  description_es = excluded.description_es,
  enabled_solo = excluded.enabled_solo,
  enabled_mesa = excluded.enabled_mesa,
  target_duration_sec = excluded.target_duration_sec,
  items_per_session = excluded.items_per_session;

-- ---------- Seeds: Cadena Táctica ----------
insert into public.content_cadena_tactica (id, prompt, links, choices, correct_index, difficulty)
values
  ('ct01', 'Campeones del Mundial', '["España 2010","Alemania 2014","?","Argentina 2022"]'::jsonb, '["Francia","Brasil","Italia","Inglaterra"]'::jsonb, 0, 'facil'),
  ('ct02', 'Carrera de Messi', '["Barcelona","?","Inter Miami"]'::jsonb, '["PSG","Real Madrid","Manchester City","Boca Juniors"]'::jsonb, 0, 'facil'),
  ('ct03', 'Sedes del Mundial', '["Brasil 2014","Rusia 2018","?"]'::jsonb, '["Qatar 2022","Marruecos 2022","China 2022","Japón 2022"]'::jsonb, 0, 'facil'),
  ('ct04', 'De atrás hacia adelante', '["Arquero","Defensor","?","Delantero"]'::jsonb, '["Mediocampista","Juez de línea","Director técnico","Utilero"]'::jsonb, 0, 'facil'),
  ('ct05', 'Carrera de Cristiano Ronaldo', '["Sporting Lisboa","Manchester United","?","Juventus"]'::jsonb, '["Real Madrid","Barcelona","PSG","Chelsea"]'::jsonb, 0, 'facil'),
  ('ct06', 'El partido, en orden', '["Himnos","Primer tiempo","?","Segundo tiempo"]'::jsonb, '["Entretiempo","Penales","Alargue","Tercer tiempo"]'::jsonb, 0, 'facil'),
  ('ct07', 'Sanciones del árbitro, de menor a mayor', '["Advertencia verbal","Tarjeta amarilla","?"]'::jsonb, '["Tarjeta roja","Tarjeta azul","Tarjeta verde","Tiro libre"]'::jsonb, 0, 'facil'),
  ('ct08', 'Mundiales ganados por Pelé', '["Suecia 1958","Chile 1962","?"]'::jsonb, '["México 1970","Inglaterra 1966","Alemania 1974","Argentina 1978"]'::jsonb, 0, 'facil'),
  ('ct09', 'Campeones del Mundial', '["Francia 1998","Brasil 2002","?","España 2010"]'::jsonb, '["Italia","Alemania","Argentina","Países Bajos"]'::jsonb, 0, 'medio'),
  ('ct10', 'Carrera de Zidane', '["Cannes","Bordeaux","?","Real Madrid"]'::jsonb, '["Juventus","Milan","Inter","Marsella"]'::jsonb, 0, 'medio'),
  ('ct11', 'Balones de Oro seguidos de Messi', '["2009","2010","?","2012"]'::jsonb, '["2011 (Messi)","2011 (Cristiano)","2011 (Xavi)","2011 (Iniesta)"]'::jsonb, 0, 'medio'),
  ('ct12', 'Carrera de Neymar', '["Santos","Barcelona","?"]'::jsonb, '["PSG","Chelsea","Real Madrid","Milan"]'::jsonb, 0, 'medio'),
  ('ct13', 'Campeones de la Copa América', '["Brasil 2019","Argentina 2021","?"]'::jsonb, '["Argentina 2024","Brasil 2024","Uruguay 2024","Colombia 2024"]'::jsonb, 0, 'medio'),
  ('ct14', 'Carrera de Di María', '["Rosario Central","Benfica","?","Manchester United"]'::jsonb, '["Real Madrid","Barcelona","Juventus","Lyon"]'::jsonb, 0, 'medio'),
  ('ct15', 'Tricampeonato de Champions del Real Madrid', '["Champions 2016","Champions 2017","?"]'::jsonb, '["Champions 2018","Champions 2019","Champions 2020","Champions 2015"]'::jsonb, 0, 'medio'),
  ('ct16', 'Carrera de Luis Suárez', '["Nacional","Groningen","Ajax","?"]'::jsonb, '["Liverpool","Everton","Arsenal","Chelsea"]'::jsonb, 0, 'medio'),
  ('ct17', 'Campeones del Mundial', '["Inglaterra 1966","Brasil 1970","?","Argentina 1978"]'::jsonb, '["Alemania Federal","Italia","Países Bajos","Uruguay"]'::jsonb, 0, 'dificil'),
  ('ct18', 'Carrera de Ronaldo Nazário', '["Cruzeiro","PSV","?","Inter"]'::jsonb, '["Barcelona","Real Madrid","Milan","Corinthians"]'::jsonb, 0, 'dificil'),
  ('ct19', 'Balones de Oro 2005-2008', '["Ronaldinho 2005","Cannavaro 2006","?","Cristiano 2008"]'::jsonb, '["Kaká","Messi","Henry","Buffon"]'::jsonb, 0, 'dificil'),
  ('ct20', 'Carrera de Riquelme', '["Boca","Barcelona","?","Boca"]'::jsonb, '["Villarreal","Valencia","Sevilla","Atlético de Madrid"]'::jsonb, 0, 'dificil'),
  ('ct21', 'Sedes de la Copa América', '["Chile 2015","Estados Unidos 2016","?","Brasil 2021"]'::jsonb, '["Brasil 2019","Argentina 2019","Perú 2019","Chile 2019"]'::jsonb, 0, 'dificil'),
  ('ct22', 'Carrera de Cavani', '["Danubio","Palermo","?","PSG"]'::jsonb, '["Napoli","Roma","Juventus","Sevilla"]'::jsonb, 0, 'dificil'),
  ('ct23', 'Mundiales jugados por Maradona', '["España 1982","México 1986","?","Estados Unidos 1994"]'::jsonb, '["Italia 1990","Francia 1998","Corea-Japón 2002","Alemania 1990"]'::jsonb, 0, 'dificil'),
  ('ct24', 'Carrera de James Rodríguez', '["Banfield","Porto","?","Real Madrid"]'::jsonb, '["Mónaco","Lyon","Benfica","Sevilla"]'::jsonb, 0, 'dificil')
on conflict (id) do update set
  prompt = excluded.prompt,
  links = excluded.links,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  difficulty = excluded.difficulty,
  active = true;

-- ---------- Seeds: Camiseta en Código ----------
insert into public.content_camiseta_codigo (id, pattern, colors, hint, choices, correct_index, difficulty)
values
  ('cc01', 'stripes', '["#75AADB","#FFFFFF"]'::jsonb, 'Selección sudamericana', '["Argentina","Uruguay","Chile","México"]'::jsonb, 0, 'facil'),
  ('cc02', 'solid', '["#FFDF00","#009C3B"]'::jsonb, 'Selección sudamericana', '["Brasil","Colombia","Ecuador","Bolivia"]'::jsonb, 0, 'facil'),
  ('cc03', 'band', '["#00337F","#FCB514"]'::jsonb, 'Club argentino', '["Boca Juniors","San Lorenzo","Millonarios","Cruz Azul"]'::jsonb, 0, 'facil'),
  ('cc04', 'sash', '["#FFFFFF","#E30613"]'::jsonb, 'Club argentino', '["River Plate","Rayo Vallecano","Flamengo","Vélez"]'::jsonb, 0, 'facil'),
  ('cc05', 'stripes', '["#004D98","#A50044"]'::jsonb, 'La Liga', '["Barcelona","PSG","Bayern","Porto"]'::jsonb, 0, 'facil'),
  ('cc06', 'solid', '["#FFFFFF","#FEBE10"]'::jsonb, 'El club con más Champions', '["Real Madrid","Valencia","Santos","Fulham"]'::jsonb, 0, 'facil'),
  ('cc07', 'solid', '["#5CBFEB","#FFFFFF"]'::jsonb, 'Selección sudamericana', '["Uruguay","Argentina","Manchester City","Napoli"]'::jsonb, 0, 'facil'),
  ('cc08', 'solid', '["#AA151B","#F1BF00"]'::jsonb, 'Selección europea', '["España","Portugal","Suiza","Turquía"]'::jsonb, 0, 'facil'),
  ('cc09', 'stripes', '["#E30613","#FFFFFF"]'::jsonb, 'La Liga', '["Atlético de Madrid","Sevilla","Independiente","Toluca"]'::jsonb, 0, 'medio'),
  ('cc10', 'hoops', '["#9FC5E8","#FFFFFF"]'::jsonb, 'Club argentino', '["Racing Club","Argentina","Gimnasia","Quilmes"]'::jsonb, 0, 'medio'),
  ('cc11', 'solid', '["#E10600","#FFFFFF"]'::jsonb, 'El Rey de Copas', '["Independiente","Boca Juniors","Racing Club","Vélez"]'::jsonb, 0, 'medio'),
  ('cc12', 'stripes', '["#0068A8","#000000"]'::jsonb, 'Serie A', '["Inter de Milán","Juventus","Milan","Napoli"]'::jsonb, 0, 'medio'),
  ('cc13', 'stripes', '["#FB090B","#000000"]'::jsonb, 'Serie A', '["Milan","Inter de Milán","Flamengo","Bayern"]'::jsonb, 0, 'medio'),
  ('cc14', 'hoops', '["#C52613","#000000"]'::jsonb, 'Brasil', '["Flamengo","Milan","Newell''s","Colón"]'::jsonb, 0, 'medio'),
  ('cc15', 'stripes', '["#000000","#FFFFFF"]'::jsonb, 'Serie A', '["Juventus","Newcastle","Botafogo","Talleres"]'::jsonb, 0, 'medio'),
  ('cc16', 'solid', '["#FF7F00","#FFFFFF"]'::jsonb, 'Selección europea', '["Países Bajos","Bélgica","Costa de Marfil","Galatasaray"]'::jsonb, 0, 'medio'),
  ('cc17', 'hoops', '["#007A33","#FFFFFF"]'::jsonb, 'Escocia', '["Celtic","Betis","Banfield","Sporting Lisboa"]'::jsonb, 0, 'dificil'),
  ('cc18', 'solid', '["#FFCD00","#005BBB"]'::jsonb, 'Selección europea', '["Suecia","Ucrania","Villarreal","Rumania"]'::jsonb, 0, 'dificil'),
  ('cc19', 'solid', '["#12A0D7","#FFFFFF"]'::jsonb, 'Serie A', '["Napoli","Lazio","Manchester City","Uruguay"]'::jsonb, 0, 'dificil'),
  ('cc20', 'sash', '["#FFFFFF","#D91023"]'::jsonb, 'Selección sudamericana', '["Perú","River Plate","Rayo Vallecano","Paraguay"]'::jsonb, 0, 'dificil'),
  ('cc21', 'stripes', '["#FFD700","#000000"]'::jsonb, 'Uruguay', '["Peñarol","Borussia Dortmund","Rosario Central","Olimpia"]'::jsonb, 0, 'dificil'),
  ('cc22', 'stripes', '["#FCB514","#003087"]'::jsonb, 'Club rosarino', '["Rosario Central","Boca Juniors","Suecia","Parma"]'::jsonb, 0, 'dificil'),
  ('cc23', 'solid', '["#6A0F2B","#FFFFFF"]'::jsonb, 'Club del sur del Gran Buenos Aires', '["Lanús","Torino","Sion","Douglas Haig"]'::jsonb, 0, 'dificil'),
  ('cc24', 'stripes', '["#D91023","#FFFFFF"]'::jsonb, 'Selección sudamericana', '["Paraguay","Atlético de Madrid","Estudiantes","Chile"]'::jsonb, 0, 'dificil')
on conflict (id) do update set
  pattern = excluded.pattern,
  colors = excluded.colors,
  hint = excluded.hint,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  difficulty = excluded.difficulty,
  active = true;

-- ---------- Seeds: Léeme la Formación ----------
insert into public.content_leeme_formacion (id, lines, choices, correct_index, difficulty)
values
  ('lf01', '[4,4,2]'::jsonb, '["4-4-2","4-3-3","3-5-2","5-3-2"]'::jsonb, 0, 'facil'),
  ('lf02', '[4,3,3]'::jsonb, '["4-3-3","4-4-2","3-4-3","4-5-1"]'::jsonb, 0, 'facil'),
  ('lf03', '[3,5,2]'::jsonb, '["3-5-2","5-3-2","4-4-2","3-4-3"]'::jsonb, 0, 'facil'),
  ('lf04', '[5,3,2]'::jsonb, '["5-3-2","3-5-2","5-4-1","4-3-3"]'::jsonb, 0, 'facil'),
  ('lf05', '[4,5,1]'::jsonb, '["4-5-1","4-4-2","5-4-1","4-3-3"]'::jsonb, 0, 'facil'),
  ('lf06', '[3,4,3]'::jsonb, '["3-4-3","4-3-3","3-5-2","4-4-2"]'::jsonb, 0, 'facil'),
  ('lf07', '[5,4,1]'::jsonb, '["5-4-1","4-5-1","5-3-2","4-4-2"]'::jsonb, 0, 'facil'),
  ('lf08', '[4,2,4]'::jsonb, '["4-2-4","4-4-2","2-4-4","4-3-3"]'::jsonb, 0, 'facil'),
  ('lf09', '[4,2,3,1]'::jsonb, '["4-2-3-1","4-3-3","4-1-4-1","4-4-2"]'::jsonb, 0, 'medio'),
  ('lf10', '[4,1,4,1]'::jsonb, '["4-1-4-1","4-5-1","4-2-3-1","4-4-2"]'::jsonb, 0, 'medio'),
  ('lf11', '[4,3,2,1]'::jsonb, '["4-3-2-1","4-2-3-1","4-3-3","4-1-4-1"]'::jsonb, 0, 'medio'),
  ('lf12', '[4,4,1,1]'::jsonb, '["4-4-1-1","4-4-2","4-2-3-1","4-5-1"]'::jsonb, 0, 'medio'),
  ('lf13', '[3,4,2,1]'::jsonb, '["3-4-2-1","3-4-3","3-5-2","4-2-3-1"]'::jsonb, 0, 'medio'),
  ('lf14', '[4,1,3,2]'::jsonb, '["4-1-3-2","4-3-1-2","4-4-2","4-1-4-1"]'::jsonb, 0, 'medio'),
  ('lf15', '[3,1,4,2]'::jsonb, '["3-1-4-2","3-5-2","3-4-1-2","4-1-4-1"]'::jsonb, 0, 'medio'),
  ('lf16', '[4,2,3,1]'::jsonb, '["4-2-3-1","4-1-3-2","4-3-2-1","4-1-4-1"]'::jsonb, 0, 'medio'),
  ('lf17', '[4,3,1,2]'::jsonb, '["4-3-1-2","4-1-3-2","4-3-2-1","4-2-3-1"]'::jsonb, 0, 'dificil'),
  ('lf18', '[3,3,3,1]'::jsonb, '["3-3-3-1","3-4-2-1","3-3-1-3","4-3-3"]'::jsonb, 0, 'dificil'),
  ('lf19', '[3,3,1,3]'::jsonb, '["3-3-1-3","3-3-3-1","3-4-3","4-3-3"]'::jsonb, 0, 'dificil'),
  ('lf20', '[2,3,5]'::jsonb, '["2-3-5 (piramidal)","WM (3-2-2-3)","4-2-4","3-5-2"]'::jsonb, 0, 'dificil'),
  ('lf21', '[3,2,2,3]'::jsonb, '["WM (3-2-2-3)","2-3-5 (piramidal)","3-4-3","4-2-4"]'::jsonb, 0, 'dificil'),
  ('lf22', '[5,2,3]'::jsonb, '["5-2-3","5-3-2","3-4-3","5-4-1"]'::jsonb, 0, 'dificil'),
  ('lf23', '[4,2,2,2]'::jsonb, '["4-2-2-2","4-4-2","4-2-3-1","4-2-4"]'::jsonb, 0, 'dificil'),
  ('lf24', '[3,5,1,1]'::jsonb, '["3-5-1-1","3-5-2","5-3-2","3-4-2-1"]'::jsonb, 0, 'dificil')
on conflict (id) do update set
  lines = excluded.lines,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  difficulty = excluded.difficulty,
  active = true;

-- ---------- Seeds: Rankeá la Racha ----------
insert into public.content_rankea_racha (id, prompt, entries, difficulty)
values
  ('rr01', 'Ordená estos Mundiales del más antiguo al más reciente', '[{"label":"Italia 90","value":1990},{"label":"Francia 98","value":1998},{"label":"Sudáfrica 2010","value":2010},{"label":"Qatar 2022","value":2022}]'::jsonb, 'facil'),
  ('rr02', 'De menos a más Mundiales ganados', '[{"label":"Inglaterra","value":1},{"label":"Argentina","value":3},{"label":"Alemania","value":4},{"label":"Brasil","value":5}]'::jsonb, 'facil'),
  ('rr03', 'Del que debutó primero al que debutó último', '[{"label":"Pelé","value":1956},{"label":"Maradona","value":1976},{"label":"Messi","value":2004},{"label":"Mbappé","value":2015}]'::jsonb, 'facil'),
  ('rr04', 'De menor a mayor duración (minutos)', '[{"label":"Entretiempo","value":15},{"label":"Un tiempo","value":45},{"label":"Partido completo","value":90},{"label":"Partido con alargue","value":120}]'::jsonb, 'facil'),
  ('rr05', 'De menos a más jugadores', '[{"label":"Arqueros en cancha por equipo","value":1},{"label":"Cambios permitidos","value":5},{"label":"Titulares por equipo","value":11},{"label":"Plantel de un Mundial","value":26}]'::jsonb, 'facil'),
  ('rr06', 'Hitos de Argentina: del más antiguo al más reciente', '[{"label":"Campeón 1978","value":1978},{"label":"Campeón 1986","value":1986},{"label":"Subcampeón 2014","value":2014},{"label":"Campeón 2022","value":2022}]'::jsonb, 'facil'),
  ('rr07', 'De menos a más equipos en la fase', '[{"label":"Final","value":2},{"label":"Semifinales","value":4},{"label":"Cuartos de final","value":8},{"label":"Octavos de final","value":16}]'::jsonb, 'facil'),
  ('rr08', 'Copas América de Argentina: de la más antigua a la más reciente', '[{"label":"Copa América 1991","value":1991},{"label":"Copa América 1993","value":1993},{"label":"Copa América 2021","value":2021},{"label":"Copa América 2024","value":2024}]'::jsonb, 'facil'),
  ('rr09', 'De menos a más Balones de Oro', '[{"label":"Ronaldinho","value":1},{"label":"Cruyff","value":3},{"label":"Cristiano Ronaldo","value":5},{"label":"Messi","value":8}]'::jsonb, 'medio'),
  ('rr10', 'De menos a más Mundiales ganados', '[{"label":"Uruguay","value":2},{"label":"Argentina","value":3},{"label":"Italia","value":4},{"label":"Brasil","value":5}]'::jsonb, 'medio'),
  ('rr11', 'De menos a más Champions ganadas', '[{"label":"Ajax","value":4},{"label":"Bayern","value":6},{"label":"Milan","value":7},{"label":"Real Madrid","value":15}]'::jsonb, 'medio'),
  ('rr12', 'Fundación de clubes: del más viejo al más nuevo', '[{"label":"Peñarol","value":1891},{"label":"River Plate","value":1901},{"label":"Racing Club","value":1903},{"label":"Boca Juniors","value":1905}]'::jsonb, 'medio'),
  ('rr13', 'Del que se retiró primero al que se retiró último', '[{"label":"Pelé","value":1977},{"label":"Maradona","value":1997},{"label":"Ronaldo Nazário","value":2011},{"label":"Iniesta","value":2024}]'::jsonb, 'medio'),
  ('rr14', 'De menos a más Libertadores ganadas', '[{"label":"Colo-Colo","value":1},{"label":"River Plate","value":4},{"label":"Boca Juniors","value":6},{"label":"Independiente","value":7}]'::jsonb, 'medio'),
  ('rr15', 'De menos a más goles en Mundiales', '[{"label":"Maradona","value":8},{"label":"Pelé","value":12},{"label":"Ronaldo Nazário","value":15},{"label":"Klose","value":16}]'::jsonb, 'medio'),
  ('rr16', 'Eurocopas de España: de la más antigua a la más reciente', '[{"label":"Eurocopa 1964","value":1964},{"label":"Eurocopa 2008","value":2008},{"label":"Eurocopa 2012","value":2012},{"label":"Eurocopa 2024","value":2024}]'::jsonb, 'medio'),
  ('rr17', 'Traspasos récord: del más barato al más caro (millones €)', '[{"label":"Zidane al Madrid (2001)","value":78},{"label":"Cristiano al Madrid (2009)","value":94},{"label":"Bale al Madrid (2013)","value":101},{"label":"Neymar al PSG (2017)","value":222}]'::jsonb, 'dificil'),
  ('rr18', 'Capacidad de estadios: de menor a mayor', '[{"label":"La Bombonera","value":54},{"label":"Maracanã","value":79},{"label":"Monumental de Núñez","value":84},{"label":"Camp Nou","value":99}]'::jsonb, 'dificil'),
  ('rr19', 'Primer Mundial jugado: del más antiguo al más reciente', '[{"label":"Uruguay","value":1930},{"label":"Colombia","value":1962},{"label":"Portugal","value":1966},{"label":"Ecuador","value":2002}]'::jsonb, 'dificil'),
  ('rr20', 'De menos a más partidos jugados en Mundiales', '[{"label":"Maradona","value":21},{"label":"Klose","value":24},{"label":"Matthäus","value":25},{"label":"Messi","value":26}]'::jsonb, 'dificil'),
  ('rr21', 'Fundación de clubes: del más viejo al más nuevo', '[{"label":"Sheffield FC","value":1857},{"label":"Nottingham Forest","value":1865},{"label":"Rangers","value":1872},{"label":"Barcelona","value":1899}]'::jsonb, 'dificil'),
  ('rr22', 'Balones de Oro: del ganado primero al ganado último', '[{"label":"Di Stéfano","value":1957},{"label":"Bobby Charlton","value":1966},{"label":"Cruyff","value":1971},{"label":"Platini","value":1983}]'::jsonb, 'dificil'),
  ('rr23', 'De menos a más Copas América ganadas', '[{"label":"Chile","value":2},{"label":"Brasil","value":9},{"label":"Uruguay","value":15},{"label":"Argentina","value":16}]'::jsonb, 'dificil'),
  ('rr24', 'Goleadores de un Mundial: de menos a más goles en esa edición', '[{"label":"Kempes 1978","value":6},{"label":"Ronaldo 2002","value":8},{"label":"Kocsis 1954","value":11},{"label":"Fontaine 1958","value":13}]'::jsonb, 'dificil')
on conflict (id) do update set
  prompt = excluded.prompt,
  entries = excluded.entries,
  difficulty = excluded.difficulty,
  active = true;

commit;
