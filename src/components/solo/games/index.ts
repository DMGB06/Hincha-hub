import type { ComponentType } from "react";
import { AtajaPenalQuestion } from "./AtajaPenalQuestion";
import { CadenaTacticaQuestion } from "./CadenaTacticaQuestion";
import { CamisetaCodigoQuestion } from "./CamisetaCodigoQuestion";
import { ClubDnaQuestion } from "./ClubDnaQuestion";
import { DecadaLocaQuestion } from "./DecadaLocaQuestion";
import { DobleCondicionQuestion } from "./DobleCondicionQuestion";
import { EitherOrQuestion } from "./EitherOrQuestion";
import { FutAnagramaQuestion } from "./FutAnagramaQuestion";
import { GolazoExactoQuestion } from "./GolazoExactoQuestion";
import { JuezLineaQuestion } from "./JuezLineaQuestion";
import { CambioDtQuestion } from "./CambioDtQuestion";
import { MasMenosQuestion } from "./MasMenosQuestion";
import { McqQuestion } from "./McqQuestion";
import { MemoriaFlashQuestion } from "./MemoriaFlashQuestion";
import { MitoVerdadQuestion } from "./MitoVerdadQuestion";
import { QuienSoyQuestion } from "./QuienSoyQuestion";
import { RankeaRachaQuestion } from "./RankeaRachaQuestion";
import { VarMentalQuestion } from "./VarMentalQuestion";
import type { GameQuestionProps } from "./types";

export type { AnswerInput, GameQuestionProps } from "./types";

/**
 * Componente de pregunta por juego. Para agregar un juego nuevo:
 * crear su componente en esta carpeta y sumarlo acá.
 */
export const GAME_QUESTIONS: Record<string, ComponentType<GameQuestionProps>> = {
  trivia_speed: McqQuestion,
  either_or: EitherOrQuestion,
  club_dna: ClubDnaQuestion,
  mito_verdad: MitoVerdadQuestion,
  detective_cifras: McqQuestion,
  fut_anagrama: FutAnagramaQuestion,
  apodos_cruzados: McqQuestion,
  doble_condicion: DobleCondicionQuestion,
  mas_menos: MasMenosQuestion,
  memoria_flash: MemoriaFlashQuestion,
  quien_soy: QuienSoyQuestion,
  cadena_tactica: CadenaTacticaQuestion,
  camiseta_codigo: CamisetaCodigoQuestion,
  cambio_dt: CambioDtQuestion,
  rankea_racha: RankeaRachaQuestion,
  decada_loca: DecadaLocaQuestion,
  var_mental: VarMentalQuestion,
  juez_linea: JuezLineaQuestion,
  ataja_penal: AtajaPenalQuestion,
  golazo_exacto: GolazoExactoQuestion,
};
