export const GAME_SLUGS = [
  "trivia_speed",
  "either_or",
  "club_dna",
  "mito_verdad",
  "detective_cifras",
  "fut_anagrama",
  "apodos_cruzados",
  "doble_condicion",
  "mas_menos",
  "memoria_flash",
  "quien_soy",
  "cadena_tactica",
  "camiseta_codigo",
  "cambio_dt",
  "rankea_racha",
  "decada_loca",
  "var_mental",
  "juez_linea",
  "ataja_penal",
  "golazo_exacto",
] as const;

export type GameSlug = (typeof GAME_SLUGS)[number];

/**
 * Campo de `SoloSession` donde vive el contenido de cada juego.
 * Lo usan el registro (service) y el snapshot de sesión (store).
 */
export const GAME_SESSION_KEYS = {
  trivia_speed: "triviaItems",
  either_or: "eitherItems",
  club_dna: "clubDnaItems",
  mito_verdad: "mitoVerdadItems",
  detective_cifras: "detectiveCifrasItems",
  fut_anagrama: "futAnagramaItems",
  apodos_cruzados: "apodosItems",
  doble_condicion: "dobleCondicionItems",
  mas_menos: "masMenosItems",
  memoria_flash: "memoriaFlashItems",
  quien_soy: "quienSoyItems",
  cadena_tactica: "cadenaTacticaItems",
  camiseta_codigo: "camisetaCodigoItems",
  cambio_dt: "cambioDtItems",
  rankea_racha: "rankeaRachaItems",
  decada_loca: "decadaLocaItems",
  var_mental: "varMentalItems",
  juez_linea: "juezLineaItems",
  ataja_penal: "atajaPenalItems",
  golazo_exacto: "golazoExactoItems",
} as const satisfies Record<GameSlug, string>;

export const GAME_LABELS: Record<GameSlug, string> = {
  trivia_speed: "Trivia Speed",
  either_or: "Este o Aquel",
  club_dna: "Club DNA",
  mito_verdad: "Mito o Verdad",
  detective_cifras: "Detective de Cifras",
  fut_anagrama: "Fut-Anagrama",
  apodos_cruzados: "Apodos Cruzados",
  doble_condicion: "Doble Condición",
  mas_menos: "Más o Menos",
  memoria_flash: "Memoria Flash",
  quien_soy: "¿Quién Soy?",
  cadena_tactica: "Cadena Táctica",
  camiseta_codigo: "Camiseta en Código",
  cambio_dt: "Cambio de DT",
  rankea_racha: "Rankeá la Racha",
  decada_loca: "Década Loca",
  var_mental: "VAR Mental",
  juez_linea: "Juez de Línea",
  ataja_penal: "Atajá el Penal",
  golazo_exacto: "Golazo Exacto",
};
