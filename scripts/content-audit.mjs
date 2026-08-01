import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

const tables = [
  "trivia_questions",
  "either_or_questions",
  "content_club_dna",
  "content_mito_verdad",
  "content_detective_cifras",
  "content_fut_anagrama",
  "content_apodos",
  "content_doble_condicion",
  "content_mas_menos",
  "content_memoria_flash",
  "content_quien_soy",
  "content_cadena_tactica",
  "content_camiseta_codigo",
  "content_cambio_dt",
  "content_rankea_racha",
  "content_decada_loca",
  "content_var_mental",
  "content_juez_linea",
  "content_ataja_penal",
  "content_golazo_exacto",
  "content_prendas",
  "content_consignas",
  "content_impostor_words",
];

for (const t of tables) {
  const { data, error, count } = await supabase
    .from(t)
    .select("*", { count: "exact", head: false })
    .limit(1000);
  if (error) {
    console.log(`${t}: ERROR ${error.message}`);
    continue;
  }
  const byDiff = { facil: 0, medio: 0, dificil: 0, sin: 0 };
  for (const row of data) {
    const d = row.difficulty ?? "sin";
    byDiff[d] = (byDiff[d] ?? 0) + 1;
  }
  console.log(
    `${t}: total=${count} facil=${byDiff.facil} medio=${byDiff.medio} dificil=${byDiff.dificil} sin=${byDiff.sin}`,
  );
}
