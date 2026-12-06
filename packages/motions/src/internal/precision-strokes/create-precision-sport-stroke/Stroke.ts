import type {
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";

/**
 * The shared authorship contract. Cue strokes also name a supporting surface.
 */
export type Stroke = IAutoMovieMotionHumanLexiconPrecisionSportParams.IHand &
  Partial<
    Pick<IAutoMovieMotionHumanLexiconPrecisionSportParams.IStroke, "tool">
  > &
  Partial<
    Pick<IAutoMovieMotionHumanLexiconPrecisionSportParams.ICue, "bridge">
  >;
