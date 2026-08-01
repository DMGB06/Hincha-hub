-- v0.7 Fase 1: dificultad en el contenido Solo.
-- 1) Columna difficulty (facil|medio|dificil, default medio) en las 11 tablas.
-- 2) Columna difficulty en solo_sessions (la elegida en practice; null en daily).
-- 3) Etiquetado del contenido seed existente (lo no listado queda medio).

alter table public.trivia_questions
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.either_or_questions
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_club_dna
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_mito_verdad
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_detective_cifras
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_fut_anagrama
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_apodos
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_doble_condicion
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_mas_menos
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_memoria_flash
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

alter table public.content_quien_soy
  add column if not exists difficulty text not null default 'medio'
  check (difficulty in ('facil', 'medio', 'dificil'));

-- Dificultad elegida al iniciar la sesión (server-side; el submit la ignora del body).
alter table public.solo_sessions
  add column if not exists difficulty text
  check (difficulty is null or difficulty in ('facil', 'medio', 'dificil'));

-- ── Etiquetado del seed ──────────────────────────────────────────────

-- Trivia Speed
update public.trivia_questions set difficulty = 'facil'
  where id in ('tr01','tr02','tr03','tr04','tr08','tr09','tr10');
update public.trivia_questions set difficulty = 'dificil'
  where id in ('tr06');

-- Este o Aquel
update public.either_or_questions set difficulty = 'facil'
  where id in ('eo01','eo03','eo05','eo06','eo07','eo08','eo10');
update public.either_or_questions set difficulty = 'dificil'
  where id in ('eo04');

-- Club DNA
update public.content_club_dna set difficulty = 'facil'
  where id in ('cd03','cd04','cd05','cd07','cd10','cd11','cd16','cd20','cd21','cd23','cd25','cd32','cd33','cd34','cd37');
update public.content_club_dna set difficulty = 'dificil'
  where id in ('cd15','cd18');

-- Mito o Verdad
update public.content_mito_verdad set difficulty = 'facil'
  where id in ('mv01','mv04','mv07','mv09');
update public.content_mito_verdad set difficulty = 'dificil'
  where id in ('mv03','mv06');

-- Detective de Cifras
update public.content_detective_cifras set difficulty = 'facil'
  where id in ('dc02');
update public.content_detective_cifras set difficulty = 'dificil'
  where id in ('dc04','dc08');

-- Fut-Anagrama
update public.content_fut_anagrama set difficulty = 'facil'
  where id in ('fa01','fa03','fa05','fa06');
update public.content_fut_anagrama set difficulty = 'dificil'
  where id in ('fa10');

-- Apodos Cruzados
update public.content_apodos set difficulty = 'facil'
  where id in ('ap02','ap03','ap04','ap05','ap08');
update public.content_apodos set difficulty = 'dificil'
  where id in ('ap07','ap10');

-- Doble Condición
update public.content_doble_condicion set difficulty = 'facil'
  where id in ('db01','db02','db04','db06');
update public.content_doble_condicion set difficulty = 'dificil'
  where id in ('db07');

-- Más o Menos
update public.content_mas_menos set difficulty = 'facil'
  where id in ('mm03','mm05','mm08');
update public.content_mas_menos set difficulty = 'dificil'
  where id in ('mm01','mm06');

-- Memoria Flash
update public.content_memoria_flash set difficulty = 'facil'
  where id in ('mf01','mf02','mf05');
update public.content_memoria_flash set difficulty = 'dificil'
  where id in ('mf06','mf08');

-- ¿Quién Soy?
update public.content_quien_soy set difficulty = 'facil'
  where id in ('qs01','qs02','qs03','qs04');
update public.content_quien_soy set difficulty = 'dificil'
  where id in ('qs08');
