import type { IAutoMovieMotionHumanThrowObjectForm } from "@automovie/interface";

/**
 * The throwing elbow's flexion at release by style, degrees, where a study
 * gives it: about 20 to 25 degrees in the overarm throw, so the middle of
 * that range (Fleisig et al. 1999). A style without one keeps its `PLACES`
 * release.
 */
export const ELBOW: Readonly<
  Partial<Record<IAutoMovieMotionHumanThrowObjectForm.Style, number>>
> = {
  overarm: 22.5,
  gridironPass: 35,
};
