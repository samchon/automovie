import type {
  AutoMovieMotionHumanRacketStroke,
  IAutoMovieMotionHumanBallSport,
} from "@automovie/interface";

/**
 * Strokes and contacts made by either the hand or a held racket.
 *
 * Only volleyball contacts participate from the set of ball-sport actions.
 */
export type CourtStrokeKind = AutoMovieMotionHumanRacketStroke | VolleyballKind;

/**
 * Volleyball cases owned by the court-stroke planner.
 */
type VolleyballKind = Extract<
  IAutoMovieMotionHumanBallSport.Kind,
  `volleyball${string}`
>;
