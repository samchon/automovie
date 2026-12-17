import type { IAutoMoviePose } from "@automovie/interface";

/** Film seconds and the pose already shown by preceding windows. */
export type IShowBakedHumanPose = (
  t: number,
  base: IAutoMoviePose,
) => IAutoMoviePose;
