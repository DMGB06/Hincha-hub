begin;

-- ============================================================
-- Reemplaza leeme_formacion por cambio_dt (Cambio de DT)
-- ============================================================

create table public.content_cambio_dt (
  id text primary key,
  situation text not null,
  formation text not null,
  lines jsonb not null,
  choices jsonb not null,
  correct_index smallint not null,
  explain_note text,
  difficulty text not null default 'medio',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_cambio_dt_id_valid check (id ~ '^[a-zA-Z0-9_-]+$'),
  constraint content_cambio_dt_situation_valid
    check (char_length(trim(situation)) between 1 and 400),
  constraint content_cambio_dt_formation_valid
    check (char_length(trim(formation)) between 1 and 40),
  constraint content_cambio_dt_lines_array check (jsonb_typeof(lines) = 'array'),
  constraint content_cambio_dt_lines_count
    check (jsonb_array_length(lines) between 2 and 5),
  constraint content_cambio_dt_choices_array check (jsonb_typeof(choices) = 'array'),
  constraint content_cambio_dt_choices_count check (jsonb_array_length(choices) = 4),
  constraint content_cambio_dt_correct_index_valid
    check (correct_index >= 0 and correct_index < 4),
  constraint content_cambio_dt_difficulty_valid
    check (difficulty in ('facil', 'medio', 'dificil'))
);

create trigger content_cambio_dt_set_updated_at
before update on public.content_cambio_dt
for each row execute function public.set_updated_at();

alter table public.content_cambio_dt enable row level security;
revoke all on table public.content_cambio_dt from anon, authenticated;

-- Retirar el juego viejo del catálogo y registrar el nuevo
delete from public.games where slug = 'leeme_formacion';

insert into public.games (
  slug, name_es, description_es, enabled_solo, enabled_mesa,
  target_duration_sec, items_per_session
)
values
  ('cambio_dt', 'Cambio de DT', 'Situación de partido: ¿qué ajuste táctico hacés?', true, false, 50, 6)
on conflict (slug) do update set
  name_es = excluded.name_es,
  description_es = excluded.description_es,
  enabled_solo = excluded.enabled_solo,
  enabled_mesa = excluded.enabled_mesa,
  target_duration_sec = excluded.target_duration_sec,
  items_per_session = excluded.items_per_session;

insert into public.content_cambio_dt
  (id, situation, formation, lines, choices, correct_index, explain_note, difficulty)
values
  -- Fácil: la necesidad ofensiva/defensiva es obvia
  ('cd01', 'Vas 0-1 al 75''. Necesitás empatar ya.', '5-4-1', '[5,4,1]'::jsonb,
   '["Pasar a 4-3-3 y meter otro delantero","Meter un tercer central","Bajar a línea de seis","Sacar al único 9 y jugar sin punta"]'::jsonb,
   0, 'Con poco tiempo y perdiendo, hay que sumar gente de ataque.', 'facil'),
  ('cd02', 'Vas 2-0 a favor al 85''. El rival empuja con todo.', '4-3-3', '[4,3,3]'::jsonb,
   '["Bajar a 5-4-1 / 5-3-2 para cerrar","Meter dos delanteros más","Pasar a 2-4-4 ultra ofensivo","Sacar al arquero y poner un líbero"]'::jsonb,
   0, 'Con ventaja tarde, priorizás no encajar.', 'facil'),
  ('cd03', 'Empate 0-0 al 70''. El partido está trabado en el mediocampo.', '4-4-2 plano', '[4,4,2]'::jsonb,
   '["Meter un enganche / pasar a 4-2-3-1","Sacar un delantero y poner un quinto defensor","Jugar con líbero puro","Sacar ambos extremos y poner dos 9 más"]'::jsonb,
   0, 'Necesitás un creador entre líneas para romper el empate.', 'facil'),
  ('cd04', 'Vas 1-0 abajo al 60'' y el rival te ahoga por las bandas.', '4-4-2', '[4,4,2]'::jsonb,
   '["Pasar a 5-3-2 con carrileros para tapar bandas","Sacar ambos laterales","Meter tres delanteros fijos","Jugar sin mediocampo"]'::jsonb,
   0, 'Si te lastiman por afuera, reforzá el costado.', 'facil'),
  ('cd05', 'Arrancás el segundo tiempo 0-0 y querés ir a buscar el partido.', '5-3-2', '[5,3,2]'::jsonb,
   '["Sacar un central y pasar a 4-3-3","Meter un sexto defensor","Bajar ambos delanteros a la última línea","Jugar con arquero libre"]'::jsonb,
   0, 'Para atacar más, soltás un central y sumás arriba.', 'facil'),
  ('cd06', 'Vas ganando 1-0 al 80'' con un hombre menos (roja).', '4-3-3', '[4,3,3]'::jsonb,
   '["Compactar a 4-4-1 / 5-3-1 y cuidar el área","Seguir en 4-3-3 a muerte","Meter dos 9 más","Sacar al arquero"]'::jsonb,
   0, 'Con uno menos y ventaja, achicás espacios.', 'facil'),
  ('cd07', 'El rival te come el mediocampo y no retenés la pelota.', '4-2-4', '[4,2,4]'::jsonb,
   '["Bajar un delantero y armar 4-3-3 / 4-2-3-1","Meter un quinto delantero","Sacar ambos pivotes","Jugar solo con extremos"]'::jsonb,
   0, 'Estás corto de volumen en el medio: sumá un mediocampista.', 'facil'),
  ('cd08', 'Penales en 5 minutos: vas empatando y no querés riesgos tontos.', '4-3-3', '[4,3,3]'::jsonb,
   '["Cerrar con un extra atrás / 5-4-1 y no abrir el partido","Atacar con línea de tres atrás","Sacar al arquero","Meter tres delanteros altos a la vez"]'::jsonb,
   0, 'Si el plan es ir a penales, no regales transiciones.', 'facil'),

  -- Medio: más matices
  ('cd09', 'Vas 1-1 al 65''. Tu 9 está solo y no le llega nadie.', '4-4-2 en línea', '[4,4,2]'::jsonb,
   '["Pasar a 4-2-3-1 con un mediapunta cerca del 9","Sacar al 9 y poner otro central","Meter un tercer arquero","Bajar ambos laterales al mediocampo fijo"]'::jsonb,
   0, 'El 9 necesita un enlace; el 4-2-3-1 lo acerca.', 'medio'),
  ('cd10', 'Vas 0-1 al 55''. Dominás posesión pero no generás claros.', '4-3-3 posesión', '[4,3,3]'::jsonb,
   '["Subir un interior / false 9 y forzar superioridad entre líneas","Meter tres centrales más","Pasar a 6-3-1","Sacar ambos extremos"]'::jsonb,
   0, 'Si hay posesión sin profundidad, necesitás desequilibrio entre líneas.', 'medio'),
  ('cd11', 'El rival te hace daño al contraataque apenas perdés la pelota.', '3-4-3 alto', '[3,4,3]'::jsonb,
   '["Bajar a 5-2-3 / 5-3-2 y cubrir la espalda de los centrales","Subir aún más la línea","Sacar al pivote","Jugar con dos arqueros"]'::jsonb,
   0, 'Línea de 3 alta es frágil al contra: reforzá atrás.', 'medio'),
  ('cd12', 'Vas 2-2 al 78''. Tenés un extremo rapidísimo en el banco.', '4-4-2 clásico', '[4,4,2]'::jsonb,
   '["Pasar a 4-3-3 / 4-2-3-1 y meter al extremo para estirar","Meter otro pivote defensivo","Sacar ambos laterales","Jugar 2-2-6"]'::jsonb,
   0, 'Con empate tarde, un desborde cambia el partido.', 'medio'),
  ('cd13', 'Tu equipo no puede salir limpio: el rival prensa arriba de a tres.', '4-2-3-1', '[4,2,3,1]'::jsonb,
   '["Bajar un mediocampista entre centrales / salir en 3+2","Seguir saliendo en corto a fuerza","Sacar ambos pivotes","Tirar pelotazos eternos sin plan B táctico (sin ajustar forma)"]'::jsonb,
   0, 'Ante presión alta, generar superioridad en la salida (línea de 3).', 'medio'),
  ('cd14', 'Vas 1-0 abajo al 70'' y el rival se planta en 5-4-1 ultra cerrado.', '4-3-3', '[4,3,3]'::jsonb,
   '["Meter un segundo punta / 4-2-4 o 4-4-2 diamante para saturar el área","Sacar ambos delanteros","Bajar a 5-5-0","Meter un líbero"]'::jsonb,
   0, 'Ante bloque bajo necesitás más presencia en área.', 'medio'),
  ('cd15', 'Tu lateral izquierdo está exhausto y el rival lo castiga una y otra vez.', '4-3-3', '[4,3,3]'::jsonb,
   '["Meter un carrilero/lateral fresco o pasar a 5 por ese lado","Sacar al extremo derecho","Meter tres 9","Ignorar la banda y seguir igual"]'::jsonb,
   0, 'Si una banda está rota, cambiás la ficha o el esquema de ese lado.', 'medio'),
  ('cd16', 'Empate 1-1 al 88''. Último cambio: tenés un cabeceador y un creativo.', '4-2-3-1', '[4,2,3,1]'::jsonb,
   '["Meter al cabeceador (segundo 9) y buscar centros / segundo palo","Meter al creativo y sacar al arquero","Sacar un delantero para poner otro central","No cambiar"]'::jsonb,
   0, 'En el minuto final un rematador de área suele ser la mejor carta.', 'medio'),

  -- Difícil: matices / trampas
  ('cd17', 'Vas 0-0 al 60''. Dominás pero el rival te anula el enganche con un pivote sombra.', '4-2-3-1', '[4,2,3,1]'::jsonb,
   '["Mover al enganche a banda / false 9 y atacar el espacio a su espalda","Insistir por el centro igual","Sacar ambos pivotes tuyos","Pasar a 5-5-0"]'::jsonb,
   0, 'Si te marcan al 10, cambiás su rol/posición, no insistís en el mismo carril.', 'dificil'),
  ('cd18', 'Vas 1-0 arriba al 70''. El rival metió dos extremos y te queda un 3 vs 3 atrás constante.', '3-5-2', '[3,5,2]'::jsonb,
   '["Bajar un mediocampista a la zaga (5-3-2) y tapar las diagonales","Seguir con línea de 3 a muerte","Sacar un central y pasar a 2 atrás","Meter tres delanteros"]'::jsonb,
   0, 'Ante dos extremos, la línea de 3 pide un quinto defensor.', 'dificil'),
  ('cd19', 'Perdés 0-2 al 50''. El rival te deja la pelota y se planta. Tenés un 9 fijo y un falso 9 en el banco.', '4-4-2', '[4,4,2]'::jsonb,
   '["Pasar a 3-4-3 / 4-3-3 con falso 9 + extremos para atraer centrales","Meter otro central","Bajar a 6-3-1","Sacar ambos delanteros"]'::jsonb,
   0, 'Ante bloque bajo temprano, necesitás atraer marcas y atacar espacios.', 'dificil'),
  ('cd20', 'Vas 1-1 al 75''. Tu mediocentro creativo está amarillo y el rival lo busca.', '4-3-3', '[4,3,3]'::jsonb,
   '["Sacarlo preventivo y meter un pivote de corte / 4-2-3-1","Dejarlo 15 minutos más sí o sí","Sacar al arquero","Meter tres extremos"]'::jsonb,
   0, 'Amarilla + rival cazándolo = riesgo de 10 vs 11; protegés al equipo.', 'dificil'),
  ('cd21', 'El partido se fue al alargue 1-1. Piernas muertas; el rival tiene más banca.', '4-2-3-1', '[4,2,3,1]'::jsonb,
   '["Simplificar a 4-4-2 / 5-3-2 compacto y jugar a transiciones cortas","Abrir a 2-4-4 con líneas largas","Sacar al pivote y dejar el medio vacío","Atacar siempre con líbero"]'::jsonb,
   0, 'En alargue con piernas pesadas, menos complejidad y más compactación.', 'dificil'),
  ('cd22', 'Vas 2-1 arriba al 82''. El rival metió un 9 referencia y tira centros. Tus centrales son chicos.', '4-3-3', '[4,3,3]'::jsonb,
   '["Meter un central alto / pasar a 5 y tapar el área","Sacar un central y jugar con dos","Meter dos extremos más","Abrir la línea de 4 al máximo"]'::jsonb,
   0, 'Si el plan rival es centro-área, sumás talla y gente en el área propia.', 'dificil'),
  ('cd23', 'Tu equipo genera poco por dentro: los interiores no entran al área y los extremos están pegados a la raya.', '4-3-3', '[4,3,3]'::jsonb,
   '["Pedir diagonales: extremos a pie cambiado / interiores al área (o 4-2-3-1)","Meter un quinto defensor","Sacar ambos extremos","Jugar solo pelotazos largos sin ajustar roles"]'::jsonb,
   0, 'El problema es de roles/ocupación, no solo de nombres en la pizarra.', 'dificil'),
  ('cd24', 'Empate 0-0 al 40''. El rival te hace un 2 vs 2 constante a la espalda de tus laterales proyectados.', '4-3-3 muy alto', '[4,3,3]'::jsonb,
   '["Bajar un poco el bloque y pedir a un interior que tape la diagonal del lateral","Subir aún más a los laterales","Sacar ambos centrales","Pasar a 2-3-5 ya"]'::jsonb,
   0, 'Antes del entretiempo, ajustar altura/cobertura suele bastar; no hace falta un cambio loco.', 'dificil')
on conflict (id) do update set
  situation = excluded.situation,
  formation = excluded.formation,
  lines = excluded.lines,
  choices = excluded.choices,
  correct_index = excluded.correct_index,
  explain_note = excluded.explain_note,
  difficulty = excluded.difficulty,
  active = true;

commit;
