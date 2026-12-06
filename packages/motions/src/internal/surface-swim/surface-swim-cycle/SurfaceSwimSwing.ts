import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** An arm's swing at a second. */
export type SurfaceSwimSwing = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanArmPhrase.ISwing;
