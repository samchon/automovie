import type {
  IAutoMovieMotionHumanPhasesBeat,
  IAutoMovieMotionHumanPhasesFilm,
  IAutoMovieMotionHumanPhasesReaction,
  IAutoMovieMotionHumanPhasesUntil,
  IAutoMovieMotionPhasesAt,
  IAutoMovieMotionPhasesCycleSpan,
} from "@automovie/interface";

/** A phase length that depends on the second its phase opens at. */
export type AnchoredPhaseLength =
  | IAutoMovieMotionPhasesAt
  | IAutoMovieMotionPhasesCycleSpan
  | IAutoMovieMotionHumanPhasesBeat
  | IAutoMovieMotionHumanPhasesFilm
  | IAutoMovieMotionHumanPhasesReaction
  | IAutoMovieMotionHumanPhasesUntil;
