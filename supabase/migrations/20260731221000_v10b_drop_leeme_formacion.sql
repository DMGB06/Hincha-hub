begin;

-- No se puede borrar el slug si hay FKs (sesiones/scores).
-- Queda retirado del catálogo (enabled_solo=false) y el server
-- ignora slugs que ya no están en GAME_SLUGS.
update public.games
set enabled_solo = false,
    name_es = 'Léeme la Formación (retirado)',
    description_es = 'Reemplazado por Cambio de DT'
where slug = 'leeme_formacion';

commit;
