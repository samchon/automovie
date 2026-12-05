import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A goal's place against the shoulder at its arrival on the posture beneath
 * (the law's base there, else the entry posture): the shoulder, the hips'
 * point the trunk turns about, the target and the arm's reach within its
 * margin, world metres.
 */
export interface IGap {
  shoulder: IAutoMovieVector3;
  pivot: IAutoMovieVector3;
  target: IAutoMovieVector3;
  reach: number;
}
