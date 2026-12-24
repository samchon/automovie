import type { IAutoMovieMotionHumanBallSport } from "@automovie/interface";

/** The team ball skills that bring their own form. */
export type TeamStrokeKind = Exclude<
  IAutoMovieMotionHumanBallSport.Kind,
  "ready" | "dribbleRelease" | "chestPass" | "highHandContest"
>;
