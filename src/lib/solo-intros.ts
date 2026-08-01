/**
 * Texto de introducción por juego: cómo se juega + un ejemplo concreto.
 * Se muestra antes de arrancar la partida (el timer no corre acá).
 */

export type GameIntro = {
  tagline: string;
  steps: string[];
  example: { setup: string; answer: string };
  scoring: string;
};

export const GAME_INTROS: Record<string, GameIntro> = {
  trivia_speed: {
    tagline: "Preguntas de fútbol contra el reloj.",
    steps: [
      "Leé la pregunta y tocá una de las 4 opciones.",
      "Al elegir pasás directo a la siguiente.",
      "Terminá antes de que se acabe el tiempo.",
    ],
    example: {
      setup: "¿Cuántos Mundiales tiene Brasil?",
      answer: "5",
    },
    scoring: "100 puntos por acierto + bonus por terminar rápido.",
  },
  either_or: {
    tagline: "Dos opciones, una sola es la correcta.",
    steps: [
      "Leé la pregunta comparativa.",
      "Tocá la opción que creés correcta (A o B).",
      "Sin vueltas: elegiste, siguiente.",
    ],
    example: {
      setup: "¿Quién tiene más Champions: Real Madrid o Milan?",
      answer: "Real Madrid",
    },
    scoring: "100 puntos por acierto + bonus de velocidad.",
  },
  club_dna: {
    tagline: "Cuatro nombres esconden un patrón.",
    steps: [
      "Mirá los 4 nombres de la lista.",
      "Según la consigna: ¿quién sobra? o ¿qué los une?",
      "Escribí tu respuesta y tocá Enviar.",
    ],
    example: {
      setup: "River, Boca, Racing, Peñarol → ¿Quién sobra?",
      answer: "Peñarol (es uruguayo, el resto argentinos)",
    },
    scoring: "100 puntos si acertás + bonus de velocidad.",
  },
  mito_verdad: {
    tagline: "¿Leyenda de barra o dato real?",
    steps: [
      "Leé la afirmación futbolera.",
      "Decidí: ¿es un mito o es verdad?",
      "Tocá el botón y pasá a la siguiente.",
    ],
    example: {
      setup: "«Pelé debutó en el Santos a los 15 años»",
      answer: "Verdad",
    },
    scoring: "100 puntos por acierto + bonus de velocidad.",
  },
  detective_cifras: {
    tagline: "Solo una cifra es la exacta.",
    steps: [
      "Leé la pregunta con datos numéricos.",
      "De las 4 cifras, una sola es la real.",
      "Tocá la que creés correcta.",
    ],
    example: {
      setup: "¿En qué año se jugó el primer Mundial? 1926 · 1930 · 1934 · 1938",
      answer: "1930",
    },
    scoring: "100 puntos por acierto + bonus de velocidad.",
  },
  fut_anagrama: {
    tagline: "Letras revueltas de un crack o un club.",
    steps: [
      "Mirá las letras desordenadas (y la pista si hay).",
      "Escribí el nombre correcto en el campo.",
      "No importan tildes ni mayúsculas.",
    ],
    example: {
      setup: "S I S E M (5 letras)",
      answer: "Messi",
    },
    scoring: "100 puntos por acierto + bonus de velocidad.",
  },
  apodos_cruzados: {
    tagline: "¿De quién es ese apodo?",
    steps: [
      "Leé el apodo famoso.",
      "Elegí entre 4 opciones a quién pertenece.",
      "Tocá tu respuesta y seguí.",
    ],
    example: {
      setup: "«La Vinotinto» → ¿qué selección es?",
      answer: "Venezuela",
    },
    scoring: "100 puntos por acierto + bonus de velocidad.",
  },
  doble_condicion: {
    tagline: "Tiene que cumplir LAS DOS.",
    steps: [
      "Mirá las dos condiciones (ej: campeón del mundo + jugó en la Premier).",
      "De las 4 opciones, una sola cumple ambas.",
      "Tocá la correcta.",
    ],
    example: {
      setup: "«Campeón del Mundo» + «Jugó en la Premier» → ¿quién?",
      answer: "Di María (Qatar 2022 y Manchester United)",
    },
    scoring: "100 puntos por acierto + bonus de velocidad.",
  },
  mas_menos: {
    tagline: "Afiná el número exacto.",
    steps: [
      "Leé la pregunta con cifra (goles, años, títulos…).",
      "Mové el slider o usá − / + hasta tu número.",
      "Tocá Confirmar: cuanto más cerca, más puntos.",
    ],
    example: {
      setup: "¿Cuántos minutos dura un partido reglamentario?",
      answer: "90 → clavado son 100 puntos",
    },
    scoring: "Hasta 100 puntos por ronda según qué tan cerca quedes.",
  },
  memoria_flash: {
    tagline: "Memorizá rápido, encontrá al intruso.",
    steps: [
      "Aparecen 4 nombres por 3,5 segundos: ¡memorizalos!",
      "Después se mezclan con un intruso que NO estaba.",
      "Tocá al intruso entre las 5 opciones.",
    ],
    example: {
      setup: "Viste: Brasil, Italia, Alemania, Uruguay → ¿cuál NO estaba?",
      answer: "Países Bajos",
    },
    scoring: "100 puntos por intruso encontrado + bonus de velocidad.",
  },
  quien_soy: {
    tagline: "Adiviná con la menor cantidad de pistas.",
    steps: [
      "Arrancás con una pista difícil.",
      "¿No te sale? Pedí otra pista (vale menos puntos).",
      "Tocá tu respuesta entre las 4 opciones.",
    ],
    example: {
      setup: "«Me dicen O Rei» → ¿quién soy?",
      answer: "Pelé",
    },
    scoring: "100 / 80 / 60 puntos según uses 1, 2 o 3 pistas.",
  },
  cadena_tactica: {
    tagline: "Una cadena con un eslabón perdido.",
    steps: [
      "Mirá la secuencia (carreras, campeones, años…).",
      "Un eslabón aparece como «?».",
      "Elegí entre 4 opciones cuál va ahí.",
    ],
    example: {
      setup: "Campeones del Mundial: España 2010 → Alemania 2014 → ? → Argentina 2022",
      answer: "Francia",
    },
    scoring: "100 puntos por eslabón correcto + bonus de velocidad.",
  },
  camiseta_codigo: {
    tagline: "Reconocé al equipo solo por los colores.",
    steps: [
      "Aparece una camiseta dibujada: colores y patrón, sin escudo.",
      "Usá la pista si hay (liga, país…).",
      "Tocá el equipo correcto entre 4 opciones.",
    ],
    example: {
      setup: "Camiseta a rayas celestes y blancas + pista «Selección sudamericana»",
      answer: "Argentina",
    },
    scoring: "100 puntos por camiseta acertada + bonus de velocidad.",
  },
  cambio_dt: {
    tagline: "Situación de partido: ¿qué cambio harías?",
    steps: [
      "Leé el marcador, el minuto y lo que necesitás.",
      "Mirá el esquema actual en la pizarra.",
      "Elegí el ajuste táctico que tiene más sentido.",
    ],
    example: {
      setup: "Vas 0-1 al 75' en un 5-4-1. Necesitás empatar.",
      answer: "Pasar a 4-3-3 y meter otro delantero",
    },
    scoring: "100 puntos por cambio acertado + bonus de velocidad.",
  },
  rankea_racha: {
    tagline: "Poné los 4 en el orden correcto.",
    steps: [
      "Leé la consigna: siempre se ordena de menor a mayor (o de más antiguo a más reciente).",
      "Tocá dos tarjetas para intercambiarlas de lugar.",
      "Cuando el orden te cierre, tocá «Confirmar orden».",
    ],
    example: {
      setup: "Mundiales: Qatar 2022 · Italia 90 · Francia 98 → ordenalos",
      answer: "Italia 90 → Francia 98 → Qatar 2022",
    },
    scoring: "100 puntos por ronda bien ordenada + bonus de velocidad.",
  },
  decada_loca: {
    tagline: "¿En qué década pasó?",
    steps: [
      "Leé el hecho futbolero.",
      "Elegí entre 4 décadas (ej. 1980s, 1990s…).",
      "Tocá y seguí.",
    ],
    example: {
      setup: "¿En qué década ganó Maradona el Mundial?",
      answer: "1980s",
    },
    scoring: "100 puntos por acierto + bonus de velocidad.",
  },
  var_mental: {
    tagline: "Sos el VAR: ¿gol válido o anulado?",
    steps: [
      "Leé la descripción de la jugada.",
      "Decidí: ¿el gol es válido o se anula?",
      "Tocá tu fallo y pasá a la siguiente.",
    ],
    example: {
      setup: "El atacante toca el balón con la mano y lo mete.",
      answer: "Anulado",
    },
    scoring: "100 puntos por fallo correcto + bonus de velocidad.",
  },
  juez_linea: {
    tagline: "Mirás el diagrama y fallás.",
    steps: [
      "Mirá la cancha: A = atacante, D = defensor, línea punteada = línea del defensor.",
      "El pase va hacia el atacante.",
      "Elegí el fallo correcto entre 4 opciones.",
    ],
    example: {
      setup: "El atacante está claramente por delante de la línea del defensor",
      answer: "Offside",
    },
    scoring: "100 puntos por fallo correcto + bonus de velocidad.",
  },
  ataja_penal: {
    tagline: "Reflejos de arquero: tirate dentro del arco.",
    steps: [
      "Ves el arco de verdad, con red y 6 zonas.",
      "Cuando arranca el tiro, tocá dónde te tirás.",
      "La pelota vuela: ves al instante si fue ATAJADA o GOL.",
    ],
    example: {
      setup: "Te tirás arriba a la derecha y la pelota iba ahí",
      answer: "¡ATAJADA! → 100 puntos",
    },
    scoring: "100 puntos por atajada + bonus de velocidad. Reacciones imposibles (<250 ms) no cuentan.",
  },
  golazo_exacto: {
    tagline: "Frená la potencia en la zona verde.",
    steps: [
      "La pelota se mueve sobre el arco / barra de potencia.",
      "Tocá «¡Frenar!» cuando esté dentro de la zona verde.",
      "Vas a ver al toque si fue GOL o AFUERA.",
    ],
    example: {
      setup: "Zona verde al 50% · frenás en 52",
      answer: "¡Golazo! → cerca de 100 puntos",
    },
    scoring: "Hasta 100 puntos por tiro según precisión. Timings imposibles no suman.",
  },
};
