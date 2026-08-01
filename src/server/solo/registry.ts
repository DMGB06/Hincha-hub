import { scoreApodosAnswers, toPublicApodos } from "@/domain/games/apodos";
import {
  PENAL_ZONES,
  scoreAtajaPenalAnswers,
  toPublicAtajaPenal,
  type AtajaPenalItem,
} from "@/domain/games/ataja-penal";
import {
  scoreCadenaTacticaAnswers,
  toPublicCadenaTactica,
  type CadenaTacticaItem,
} from "@/domain/games/cadena-tactica";
import {
  scoreCamisetaCodigoAnswers,
  toPublicCamisetaCodigo,
  type CamisetaCodigoItem,
} from "@/domain/games/camiseta-codigo";
import {
  scoreDecadaLocaAnswers,
  toPublicDecadaLoca,
  type DecadaLocaItem,
} from "@/domain/games/decada-loca";
import {
  scoreGolazoExactoAnswers,
  toPublicGolazoExacto,
  type GolazoExactoItem,
} from "@/domain/games/golazo-exacto";
import {
  scoreJuezLineaAnswers,
  toPublicJuezLinea,
  type JuezLineaItem,
} from "@/domain/games/juez-linea";
import {
  scoreCambioDtAnswers,
  toPublicCambioDt,
  type CambioDtItem,
} from "@/domain/games/cambio-dt";
import {
  isValidOrder,
  scoreRankeaRachaAnswers,
  shuffleRankeaItem,
  toPublicRankeaRacha,
  type RankeaRachaItem,
} from "@/domain/games/rankea-racha";
import {
  scoreVarMentalAnswers,
  toPublicVarMental,
  type VarMentalItem,
} from "@/domain/games/var-mental";
import {
  scoreClubDnaAnswer,
  toPublicClubDna,
  type ClubDnaPuzzle,
} from "@/domain/games/club-dna";
import {
  scoreDetectiveCifrasAnswers,
  toPublicDetectiveCifras,
  type DetectiveCifrasItem,
} from "@/domain/games/detective-cifras";
import {
  scoreDobleCondicionAnswers,
  toPublicDobleCondicion,
  type DobleCondicionItem,
} from "@/domain/games/doble-condicion";
import {
  scoreEitherOrAnswers,
  toPublicEitherOr,
  type EitherOrItem,
} from "@/domain/games/either-or";
import {
  scoreFutAnagramaAnswers,
  toPublicFutAnagrama,
  type FutAnagramaItem,
} from "@/domain/games/fut-anagrama";
import {
  scoreMasMenosAnswers,
  toPublicMasMenos,
  type MasMenosItem,
} from "@/domain/games/mas-menos";
import {
  buildMemoriaPlayable,
  scoreMemoriaFlashAnswers,
  toPublicMemoriaFlash,
  type MemoriaFlashItem,
  type MemoriaFlashPlayable,
} from "@/domain/games/memoria-flash";
import {
  scoreMitoVerdadAnswers,
  toPublicMitoVerdad,
  type MitoVerdadItem,
} from "@/domain/games/mito-verdad";
import {
  scoreQuienSoyAnswers,
  toPublicQuienSoy,
  type QuienSoyItem,
} from "@/domain/games/quien-soy";
import { shuffleMcqItem } from "@/domain/games/shuffle";
import {
  scoreTriviaAnswers,
  toPublicTrivia,
  type TriviaQuestion,
} from "@/domain/games/trivia";
import type { Difficulty } from "@/domain/solo/difficulty";
import { ApiError } from "@/lib/api";
import type { ApodosItem } from "@/domain/games/apodos";
import type { GameSlug } from "@/server/solo/content";
import { store } from "@/server/store";

export type ScoreResult = { score: number; correct: number; total: number };

/** Respuesta cruda tal como llega en el body del submit. */
export type SubmittedAnswer = {
  itemId: string;
  choiceIndex?: number;
  choice?: "A" | "B" | "mito" | "verdad" | "valido" | "anulado";
  answerText?: string;
  value?: number;
  cluesUsed?: number;
  /** Rankeá la Racha: permutación de índices en el orden propuesto. */
  order?: number[];
  /** Atajá el Penal: zona tocada (0–5). */
  zone?: number;
  /** Skill games: tiempo de reacción reportado por el cliente. */
  reactionMs?: number;
};

type SessionItem = { id: string; difficulty?: Difficulty };

/** Todo ítem público conserva su id (el cliente lo usa para responder). */
export type PublicItem = { id: string };

/**
 * Contrato que declara cada juego Solo. Agregar un juego nuevo es:
 * dominio en src/domain/games/ + una entrada acá + componente cliente
 * + migración de contenido. Los archivos centrales no se tocan.
 */
export type GameDefinition = {
  slug: GameSlug;
  /** Mensaje 503 cuando la tabla de contenido está vacía. */
  emptyMessage: string;
  getPool(): Promise<SessionItem[]>;
  /**
   * Transformación por ítem al armar la sesión (determinista por seed),
   * p. ej. barajar choices o pre-armar la grilla. La SELECCIÓN de ítems
   * (por dificultad) es genérica y vive en service.ts.
   */
  prepareItem?(item: SessionItem, seed: string): SessionItem;
  /** Versión pública (sin respuestas) que se manda al cliente. */
  toPublic(item: SessionItem, ctx: { publicSeed: string }): PublicItem;
  /** Chequeo de shape de una respuesta individual del submit. */
  isValidAnswer(answer: SubmittedAnswer): boolean;
  /** Puntúa la sesión completa. */
  score(
    items: SessionItem[],
    answers: SubmittedAnswer[],
    durationMs: number,
    targetDurationSec: number,
  ): ScoreResult;
};

/**
 * Tipado fuerte por juego, borrado al guardar en el registro.
 * TPool = fila del pool de contenido; TItem = ítem guardado en la sesión
 * (difieren en juegos como Memoria Flash, que pre-arma la grilla).
 */
function defineGame<TPool extends SessionItem, TItem extends SessionItem = TPool>(def: {
  slug: GameSlug;
  emptyMessage: string;
  getPool(): Promise<TPool[]>;
  prepareItem?(item: TPool, seed: string): TItem;
  toPublic(item: TItem, ctx: { publicSeed: string }): PublicItem;
  isValidAnswer(answer: SubmittedAnswer): boolean;
  score(
    items: TItem[],
    answers: SubmittedAnswer[],
    durationMs: number,
    targetDurationSec: number,
  ): ScoreResult;
}): GameDefinition {
  return def as unknown as GameDefinition;
}

function isMcqChoice(answer: SubmittedAnswer): boolean {
  return (
    Number.isInteger(answer.choiceIndex) &&
    (answer.choiceIndex as number) >= 0 &&
    (answer.choiceIndex as number) <= 3
  );
}

function hasText(answer: SubmittedAnswer): boolean {
  return Boolean(answer.answerText && answer.answerText.trim());
}

function mcqAnswers(answers: SubmittedAnswer[]) {
  return answers.map((a) => ({
    itemId: a.itemId,
    choiceIndex: a.choiceIndex ?? -1,
  }));
}

export const GAME_REGISTRY: Record<GameSlug, GameDefinition> = {
  trivia_speed: defineGame<TriviaQuestion>({
    slug: "trivia_speed",
    emptyMessage: "No hay trivia.",
    getPool: () => store.getTriviaPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicTrivia,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreTriviaAnswers(items, mcqAnswers(answers), durationMs, targetDurationSec),
  }),

  either_or: defineGame<EitherOrItem>({
    slug: "either_or",
    emptyMessage: "No hay Este o Aquel.",
    getPool: () => store.getEitherOrPool(),
    toPublic: toPublicEitherOr,
    isValidAnswer: (a) => a.choice === "A" || a.choice === "B",
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreEitherOrAnswers(
        items,
        answers
          .filter(
            (a): a is SubmittedAnswer & { choice: "A" | "B" } =>
              a.choice === "A" || a.choice === "B",
          )
          .map((a) => ({ itemId: a.itemId, choice: a.choice })),
        durationMs,
        targetDurationSec,
      ),
  }),

  club_dna: defineGame<ClubDnaPuzzle>({
    slug: "club_dna",
    emptyMessage: "No hay Club DNA.",
    getPool: () => store.getClubDnaPool(),
    toPublic: toPublicClubDna,
    isValidAnswer: hasText,
    score: (items, answers, durationMs, targetDurationSec) => {
      const puzzle = items[0];
      if (!puzzle) {
        throw new ApiError("CONTENT_UNAVAILABLE", "Sesión inválida.", 503);
      }
      const answer = answers.find((a) => a.itemId === puzzle.id);
      return scoreClubDnaAnswer(
        puzzle,
        answer?.answerText ?? "",
        durationMs,
        targetDurationSec,
      );
    },
  }),

  mito_verdad: defineGame<MitoVerdadItem>({
    slug: "mito_verdad",
    emptyMessage: "No hay Mito o Verdad.",
    getPool: () => store.getMitoVerdadPool(),
    toPublic: toPublicMitoVerdad,
    isValidAnswer: (a) => a.choice === "mito" || a.choice === "verdad",
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreMitoVerdadAnswers(
        items,
        answers
          .filter(
            (a): a is SubmittedAnswer & { choice: "mito" | "verdad" } =>
              a.choice === "mito" || a.choice === "verdad",
          )
          .map((a) => ({ itemId: a.itemId, choice: a.choice })),
        durationMs,
        targetDurationSec,
      ),
  }),

  detective_cifras: defineGame<DetectiveCifrasItem>({
    slug: "detective_cifras",
    emptyMessage: "No hay Detective de Cifras.",
    getPool: () => store.getDetectiveCifrasPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicDetectiveCifras,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreDetectiveCifrasAnswers(
        items,
        mcqAnswers(answers),
        durationMs,
        targetDurationSec,
      ),
  }),

  fut_anagrama: defineGame<FutAnagramaItem>({
    slug: "fut_anagrama",
    emptyMessage: "No hay Fut-Anagrama.",
    getPool: () => store.getFutAnagramaPool(),
    toPublic: (item, ctx) => toPublicFutAnagrama(item, ctx.publicSeed),
    isValidAnswer: hasText,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreFutAnagramaAnswers(
        items,
        answers.map((a) => ({
          itemId: a.itemId,
          answerText: a.answerText ?? "",
        })),
        durationMs,
        targetDurationSec,
      ),
  }),

  apodos_cruzados: defineGame<ApodosItem>({
    slug: "apodos_cruzados",
    emptyMessage: "No hay Apodos Cruzados.",
    getPool: () => store.getApodosPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicApodos,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreApodosAnswers(items, mcqAnswers(answers), durationMs, targetDurationSec),
  }),

  doble_condicion: defineGame<DobleCondicionItem>({
    slug: "doble_condicion",
    emptyMessage: "No hay Doble Condición.",
    getPool: () => store.getDobleCondicionPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicDobleCondicion,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreDobleCondicionAnswers(
        items,
        mcqAnswers(answers),
        durationMs,
        targetDurationSec,
      ),
  }),

  mas_menos: defineGame<MasMenosItem>({
    slug: "mas_menos",
    emptyMessage: "No hay Más o Menos.",
    getPool: () => store.getMasMenosPool(),
    toPublic: toPublicMasMenos,
    isValidAnswer: (a) => typeof a.value === "number" && Number.isFinite(a.value),
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreMasMenosAnswers(
        items,
        answers.map((a) => ({
          itemId: a.itemId,
          value: a.value ?? Number.NaN,
        })),
        durationMs,
        targetDurationSec,
      ),
  }),

  memoria_flash: defineGame<MemoriaFlashItem, MemoriaFlashPlayable>({
    slug: "memoria_flash",
    emptyMessage: "No hay Memoria Flash.",
    getPool: () => store.getMemoriaFlashPool(),
    prepareItem: (item, seed) => buildMemoriaPlayable(item, `${seed}:${item.id}`),
    toPublic: toPublicMemoriaFlash,
    isValidAnswer: (a) =>
      Number.isInteger(a.choiceIndex) &&
      (a.choiceIndex as number) >= 0 &&
      (a.choiceIndex as number) <= 4,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreMemoriaFlashAnswers(
        items,
        mcqAnswers(answers),
        durationMs,
        targetDurationSec,
      ),
  }),

  quien_soy: defineGame<QuienSoyItem>({
    slug: "quien_soy",
    emptyMessage: "No hay Quién Soy.",
    getPool: () => store.getQuienSoyPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicQuienSoy,
    isValidAnswer: (a) =>
      isMcqChoice(a) &&
      (a.cluesUsed === undefined ||
        (Number.isInteger(a.cluesUsed) && a.cluesUsed >= 1 && a.cluesUsed <= 3)),
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreQuienSoyAnswers(
        items,
        answers.map((a) => ({
          itemId: a.itemId,
          choiceIndex: a.choiceIndex ?? -1,
          cluesUsed: a.cluesUsed ?? 3,
        })),
        durationMs,
        targetDurationSec,
      ),
  }),

  cadena_tactica: defineGame<CadenaTacticaItem>({
    slug: "cadena_tactica",
    emptyMessage: "No hay Cadena Táctica.",
    getPool: () => store.getCadenaTacticaPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicCadenaTactica,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreCadenaTacticaAnswers(
        items,
        mcqAnswers(answers),
        durationMs,
        targetDurationSec,
      ),
  }),

  camiseta_codigo: defineGame<CamisetaCodigoItem>({
    slug: "camiseta_codigo",
    emptyMessage: "No hay Camiseta en Código.",
    getPool: () => store.getCamisetaCodigoPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicCamisetaCodigo,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreCamisetaCodigoAnswers(
        items,
        mcqAnswers(answers),
        durationMs,
        targetDurationSec,
      ),
  }),

  cambio_dt: defineGame<CambioDtItem>({
    slug: "cambio_dt",
    emptyMessage: "No hay Cambio de DT.",
    getPool: () => store.getCambioDtPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicCambioDt,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreCambioDtAnswers(
        items,
        mcqAnswers(answers),
        durationMs,
        targetDurationSec,
      ),
  }),

  rankea_racha: defineGame<RankeaRachaItem>({
    slug: "rankea_racha",
    emptyMessage: "No hay Rankeá la Racha.",
    getPool: () => store.getRankeaRachaPool(),
    prepareItem: (item, seed) => shuffleRankeaItem(item, seed),
    toPublic: toPublicRankeaRacha,
    isValidAnswer: (a) => isValidOrder(a.order, 4),
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreRankeaRachaAnswers(
        items,
        answers.map((a) => ({ itemId: a.itemId, order: a.order })),
        durationMs,
        targetDurationSec,
      ),
  }),

  decada_loca: defineGame<DecadaLocaItem>({
    slug: "decada_loca",
    emptyMessage: "No hay Década Loca.",
    getPool: () => store.getDecadaLocaPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicDecadaLoca,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreDecadaLocaAnswers(
        items,
        mcqAnswers(answers),
        durationMs,
        targetDurationSec,
      ),
  }),

  var_mental: defineGame<VarMentalItem>({
    slug: "var_mental",
    emptyMessage: "No hay VAR Mental.",
    getPool: () => store.getVarMentalPool(),
    toPublic: toPublicVarMental,
    isValidAnswer: (a) => a.choice === "valido" || a.choice === "anulado",
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreVarMentalAnswers(
        items,
        answers.map((a) => ({
          itemId: a.itemId,
          choice: a.choice as "valido" | "anulado",
        })),
        durationMs,
        targetDurationSec,
      ),
  }),

  juez_linea: defineGame<JuezLineaItem>({
    slug: "juez_linea",
    emptyMessage: "No hay Juez de Línea.",
    getPool: () => store.getJuezLineaPool(),
    prepareItem: (item, seed) => shuffleMcqItem(item, seed),
    toPublic: toPublicJuezLinea,
    isValidAnswer: isMcqChoice,
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreJuezLineaAnswers(
        items,
        mcqAnswers(answers),
        durationMs,
        targetDurationSec,
      ),
  }),

  ataja_penal: defineGame<AtajaPenalItem>({
    slug: "ataja_penal",
    emptyMessage: "No hay Atajá el Penal.",
    getPool: () => store.getAtajaPenalPool(),
    toPublic: toPublicAtajaPenal,
    isValidAnswer: (a) =>
      Number.isInteger(a.zone) &&
      (a.zone as number) >= 0 &&
      (a.zone as number) < PENAL_ZONES &&
      typeof a.reactionMs === "number" &&
      Number.isFinite(a.reactionMs),
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreAtajaPenalAnswers(
        items,
        answers.map((a) => ({
          itemId: a.itemId,
          zone: a.zone,
          reactionMs: a.reactionMs,
        })),
        durationMs,
        targetDurationSec,
      ),
  }),

  golazo_exacto: defineGame<GolazoExactoItem>({
    slug: "golazo_exacto",
    emptyMessage: "No hay Golazo Exacto.",
    getPool: () => store.getGolazoExactoPool(),
    toPublic: toPublicGolazoExacto,
    isValidAnswer: (a) =>
      typeof a.value === "number" &&
      Number.isFinite(a.value) &&
      a.value >= 0 &&
      a.value <= 100 &&
      typeof a.reactionMs === "number" &&
      Number.isFinite(a.reactionMs),
    score: (items, answers, durationMs, targetDurationSec) =>
      scoreGolazoExactoAnswers(
        items,
        answers.map((a) => ({
          itemId: a.itemId,
          value: a.value,
          reactionMs: a.reactionMs,
        })),
        durationMs,
        targetDurationSec,
      ),
  }),
};
