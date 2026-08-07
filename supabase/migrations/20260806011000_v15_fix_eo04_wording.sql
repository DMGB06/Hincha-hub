-- eo04 tenía wording ambiguo: "¿Qué es más alto...? / El ancho / La altura"
-- confunde porque una opción se llama literalmente "El ancho", que no es
-- una magnitud de "alto". La respuesta correcta (A, el ancho es mayor:
-- 7,32 m vs 2,44 m) no cambia, solo se reformula la pregunta.
update public.either_or_questions
set prompt = '¿Qué mide más en un arco reglamentario: el ancho o la altura?'
where id = 'eo04';
