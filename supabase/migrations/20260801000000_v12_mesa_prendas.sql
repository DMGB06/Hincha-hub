-- v12: Prenda del Hincha — prendas para el último puesto de los juegos party.
-- Curadas: sin alcohol, sin humillación, sin riesgo físico. `intensidad`
-- permite filtrar a futuro; el host puede apagar la capa entera en el lobby.

create table public.content_prendas (
  id text primary key,
  texto text not null,
  tipo text not null,
  intensidad text not null default 'suave',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_prendas_texto_valid check (char_length(trim(texto)) between 10 and 200),
  constraint content_prendas_tipo_valid check (tipo in ('verbal', 'actuada', 'vocal')),
  constraint content_prendas_intensidad_valid check (intensidad in ('suave', 'media'))
);

create trigger content_prendas_set_updated_at
before update on public.content_prendas
for each row execute function public.set_updated_at();

alter table public.content_prendas enable row level security;
revoke all on table public.content_prendas from anon, authenticated;

insert into public.content_prendas (id, texto, tipo, intensidad) values
  -- Vocales (cantar / relatar)
  ('pr01', 'Cantá el hit de tu hinchada a capela durante 10 segundos.', 'vocal', 'suave'),
  ('pr02', 'Relatá un gol imaginario tuyo como relator de radio, con apellido incluido.', 'vocal', 'media'),
  ('pr03', 'Gritá "¡GOOOOL!" sostenido lo más largo que puedas sin respirar.', 'vocal', 'suave'),
  ('pr04', 'Cantá el feliz cumpleaños como si fuera un cántico de cancha.', 'vocal', 'media'),
  ('pr05', 'Imitá la voz de un comentarista analizando la jugada "polémica" de esta mesa.', 'vocal', 'media'),
  ('pr06', 'Inventá y cantá un cántico para el jugador que va primero en la mesa.', 'vocal', 'media'),
  -- Actuadas (mímica / gesto)
  ('pr07', 'Actuá tu festejo de gol más exagerado, en cámara lenta.', 'actuada', 'suave'),
  ('pr08', 'Hacé la estatua del "pibe que erró el penal" durante 15 segundos.', 'actuada', 'suave'),
  ('pr09', 'Imitá a un arquero atajando tres penales seguidos, con sonido de relato.', 'actuada', 'media'),
  ('pr10', 'Actuá que el VAR te anula un gol y pasás de festejar a lamentarte.', 'actuada', 'media'),
  ('pr11', 'Hacé jueguito con una pelota invisible durante 10 segundos, bien concentrado.', 'actuada', 'suave'),
  ('pr12', 'Imitá al DT enojado dando indicaciones desde el banco, sin hablar.', 'actuada', 'suave'),
  ('pr13', 'Festejá como si hubieras ganado esta partida, aunque saliste último.', 'actuada', 'suave'),
  ('pr14', 'Actuá la corrida de un jugador que se calambró en el minuto 90.', 'actuada', 'media'),
  -- Verbales (decir / confesar futbolero)
  ('pr15', 'Contá tu peor momento como hincha en 20 segundos.', 'verbal', 'suave'),
  ('pr16', 'Elogiá al clásico rival de tu club con tres cumplidos sinceros.', 'verbal', 'media'),
  ('pr17', 'Decí el once titular de tu equipo ideal en menos de 30 segundos.', 'verbal', 'suave'),
  ('pr18', 'Defendé con seriedad la frase: "el fútbol era mejor antes".', 'verbal', 'suave'),
  ('pr19', 'Confesá una cábala futbolera tuya que nunca contaste.', 'verbal', 'suave'),
  ('pr20', 'Explicá la regla del offside como si la mesa tuviera 5 años.', 'verbal', 'suave'),
  ('pr21', 'Hacé una promesa futbolera para la próxima partida y cumplila.', 'verbal', 'suave'),
  ('pr22', 'Decí tres apodos de jugadores y qué jugador es cada uno, sin dudar.', 'verbal', 'media'),
  ('pr23', 'Vendé a la mesa tu club como si fueras su representante de marketing.', 'verbal', 'media'),
  ('pr24', 'Pedile disculpas formales a la pelota por la partida que acabás de jugar.', 'verbal', 'suave');
