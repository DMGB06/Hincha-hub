/**
 * Verificación de scoring de los 20 juegos Solo: juega cada uno vía API
 * respondiendo TODO correcto (respuestas leídas de la DB con service key)
 * y exige correct === total.
 * Uso: node --env-file=.env scripts/verify-solo-games.mjs
 */
import { createClient } from "@supabase/supabase-js";

const BASE = process.env.SMOKE_BASE ?? "http://localhost:3000";
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

let cookie = "";
async function api(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} -> ${res.status}: ${JSON.stringify(json)}`);
  return json.data ?? json;
}

async function rows(table, columns, ids) {
  const { data, error } = await db.from(table).select(columns).in("id", ids);
  if (error) throw new Error(`${table}: ${error.message}`);
  return new Map(data.map((r) => [r.id, r]));
}

/** Índice de la respuesta correcta dentro de las choices públicas (barajadas). */
function indexByString(publicChoices, correctString, gameId) {
  const i = publicChoices.indexOf(correctString);
  if (i < 0) {
    throw new Error(
      `${gameId}: la correcta "${correctString}" no está en ${JSON.stringify(publicChoices)}`,
    );
  }
  return i;
}

const BUILDERS = {
  trivia_speed: async (items) => {
    const byId = await rows("trivia_questions", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  either_or: async (items) => {
    const byId = await rows("either_or_questions", "id,correct", items.map((i) => i.id));
    return items.map((it) => ({ itemId: it.id, choice: byId.get(it.id).correct }));
  },
  club_dna: async (items) => {
    const byId = await rows("content_club_dna", "id,answer", items.map((i) => i.id));
    return items.map((it) => ({ itemId: it.id, answerText: byId.get(it.id).answer }));
  },
  mito_verdad: async (items) => {
    const byId = await rows("content_mito_verdad", "id,correct", items.map((i) => i.id));
    return items.map((it) => ({ itemId: it.id, choice: byId.get(it.id).correct }));
  },
  detective_cifras: async (items) => {
    const byId = await rows("content_detective_cifras", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  fut_anagrama: async (items) => {
    const byId = await rows("content_fut_anagrama", "id,answer", items.map((i) => i.id));
    return items.map((it) => ({ itemId: it.id, answerText: byId.get(it.id).answer }));
  },
  apodos_cruzados: async (items) => {
    const byId = await rows("content_apodos", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  doble_condicion: async (items) => {
    const byId = await rows("content_doble_condicion", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  mas_menos: async (items) => {
    const byId = await rows("content_mas_menos", "id,value_real", items.map((i) => i.id));
    return items.map((it) => ({ itemId: it.id, value: Number(byId.get(it.id).value_real) }));
  },
  memoria_flash: async (items) => {
    const byId = await rows("content_memoria_flash", "id,intruder", items.map((i) => i.id));
    return items.map((it) => {
      const idx = it.grid.indexOf(byId.get(it.id).intruder);
      if (idx < 0) throw new Error(`${it.id}: intruso no está en la grilla`);
      return { itemId: it.id, choiceIndex: idx };
    });
  },
  quien_soy: async (items) => {
    const byId = await rows("content_quien_soy", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return {
        itemId: it.id,
        choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id),
        cluesUsed: 1,
      };
    });
  },
  cadena_tactica: async (items) => {
    const byId = await rows("content_cadena_tactica", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  camiseta_codigo: async (items) => {
    const byId = await rows("content_camiseta_codigo", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  cambio_dt: async (items) => {
    const byId = await rows("content_cambio_dt", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  rankea_racha: async (items) => {
    const byId = await rows("content_rankea_racha", "id,entries", items.map((i) => i.id));
    return items.map((it) => {
      const valueOf = new Map(byId.get(it.id).entries.map((e) => [e.label, e.value]));
      const order = it.entries
        .map((label, idx) => {
          const value = valueOf.get(label);
          if (value === undefined) throw new Error(`${it.id}: etiqueta "${label}" no está en la DB`);
          return { idx, value };
        })
        .sort((a, b) => a.value - b.value)
        .map((e) => e.idx);
      return { itemId: it.id, order };
    });
  },
  decada_loca: async (items) => {
    const byId = await rows("content_decada_loca", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  var_mental: async (items) => {
    const byId = await rows("content_var_mental", "id,correct", items.map((i) => i.id));
    return items.map((it) => ({ itemId: it.id, choice: byId.get(it.id).correct }));
  },
  juez_linea: async (items) => {
    const byId = await rows("content_juez_linea", "id,choices,correct_index", items.map((i) => i.id));
    return items.map((it) => {
      const r = byId.get(it.id);
      return { itemId: it.id, choiceIndex: indexByString(it.choices, r.choices[r.correct_index], it.id) };
    });
  },
  ataja_penal: async (items) => {
    const byId = await rows("content_ataja_penal", "id,correct_zone", items.map((i) => i.id));
    return items.map((it) => ({
      itemId: it.id,
      zone: byId.get(it.id).correct_zone,
      reactionMs: 400,
    }));
  },
  golazo_exacto: async (items) => {
    // El target viaja en el payload público (juego de timing).
    return items.map((it) => ({
      itemId: it.id,
      value: it.target,
      reactionMs: 400,
    }));
  },
};

await api("/api/solo/bootstrap", { method: "POST", body: JSON.stringify({ nick: "VerifyBot" }) });

const failures = [];
for (const [slug, build] of Object.entries(BUILDERS)) {
  try {
    const start = await api("/api/solo/practice/start", {
      method: "POST",
      body: JSON.stringify({ gameSlug: slug }),
    });
    const answers = await build(start.items);
    const result = await api("/api/solo/submit", {
      method: "POST",
      body: JSON.stringify({ sessionId: start.sessionId, answers }),
    });
    const { correct, total } = result.breakdown;
    const status = correct === total ? "OK " : "FAIL";
    if (correct !== total) {
      failures.push(`${slug}: ${correct}/${total} con respuestas correctas`);
    }
    console.log(`${status} ${slug.padEnd(17)} correctas ${correct}/${total} · score ${result.score}`);
  } catch (e) {
    failures.push(`${slug}: ${e.message}`);
    console.log(`FAIL ${slug.padEnd(17)} ${e.message}`);
  }
}

// Modo Daily: mismo flujo con el juego que toque hoy.
try {
  const start = await api("/api/solo/daily/start", { method: "POST" });
  const build = BUILDERS[start.gameSlug];
  if (!build) throw new Error(`daily con juego desconocido: ${start.gameSlug}`);
  const answers = await build(start.items);
  const result = await api("/api/solo/submit", {
    method: "POST",
    body: JSON.stringify({ sessionId: start.sessionId, answers }),
  });
  const { correct, total } = result.breakdown;
  if (correct !== total) {
    failures.push(`daily(${start.gameSlug}): ${correct}/${total}`);
  }
  console.log(
    `${correct === total ? "OK " : "FAIL"} daily → ${start.gameSlug.padEnd(12)} correctas ${correct}/${total} · score ${result.score}`,
  );
} catch (e) {
  failures.push(`daily: ${e.message}`);
  console.log(`FAIL daily: ${e.message}`);
}

// Dificultad (v0.7): mismo juego a las 3 bandas; el multiplicador del server
// debe hacer que difícil pague estrictamente más que fácil a igual acierto.
const difficultyScores = {};
for (const difficulty of ["facil", "medio", "dificil"]) {
  try {
    const start = await api("/api/solo/practice/start", {
      method: "POST",
      body: JSON.stringify({ gameSlug: "trivia_speed", difficulty }),
    });
    if (start.difficulty !== difficulty) {
      throw new Error(`el server no devolvió difficulty=${difficulty}`);
    }
    const answers = await BUILDERS.trivia_speed(start.items);
    const result = await api("/api/solo/submit", {
      method: "POST",
      body: JSON.stringify({ sessionId: start.sessionId, answers }),
    });
    const { correct, total } = result.breakdown;
    if (correct !== total) {
      failures.push(`dificultad ${difficulty}: ${correct}/${total}`);
    }
    difficultyScores[difficulty] = result.score;
    console.log(
      `${correct === total ? "OK " : "FAIL"} trivia ${difficulty.padEnd(8)} correctas ${correct}/${total} · score ${result.score}`,
    );
  } catch (e) {
    failures.push(`dificultad ${difficulty}: ${e.message}`);
    console.log(`FAIL dificultad ${difficulty}: ${e.message}`);
  }
}
if (
  difficultyScores.facil !== undefined &&
  difficultyScores.dificil !== undefined &&
  difficultyScores.dificil <= difficultyScores.facil
) {
  failures.push(
    `multiplicador: difícil (${difficultyScores.dificil}) no supera a fácil (${difficultyScores.facil})`,
  );
}

if (failures.length) {
  console.log(`\n${failures.length} juego(s) con problemas:`);
  for (const f of failures) console.log(` - ${f}`);
  process.exit(1);
}
console.log(
  "\nVERIFICACIÓN: 20 juegos + daily + 3 dificultades puntúan bien con respuestas correctas.",
);
