import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export type PrepareMixHumanPostureShapeFromShape = Pick<
  IAutoMovieMotionHumanPosture,
  "joints" | "limbs" | "digits" | "compression"
>;
