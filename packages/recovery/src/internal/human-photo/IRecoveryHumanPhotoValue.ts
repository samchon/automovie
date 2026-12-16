import type { IAutoMovieRecoveryHumanPhotoReading } from "@automovie/interface";

/** A photo's millimetre reading before the measure's value is known. */
export type IRecoveryHumanPhotoValue = Omit<
  IAutoMovieRecoveryHumanPhotoReading,
  "residual"
>;
