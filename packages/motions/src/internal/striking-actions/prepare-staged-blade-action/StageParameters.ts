import type {
  IAutoMovieMotionHumanLexiconBladeParams,
} from "@automovie/interface";

import type { StageKind } from "./StageKind";

export type StageParameters<Kind extends StageKind> =
  IAutoMovieMotionHumanLexiconBladeParams[Kind];
