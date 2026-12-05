import type { IAutoMovieMotionHumanThrowObjectForm } from "@automovie/interface";

/**
 * The trunk's forward inclination at release by style, degrees: about 30
 * degrees in the overarm throw (Fleisig, Barrentine, Zheng, Escamilla and
 * Andrews 1999, J Biomech 32:1371). No study read gives the underarm throw's
 * or the toss's, so they stay upright (provisional).
 */
export const TILT: Readonly<
  Record<IAutoMovieMotionHumanThrowObjectForm.Style, number>
> = {
  overarm: 30,
  underarm: 0,
  toss: 0,
  windmill: 7,
  cricket: 21,
  bowling: 39,
  rugby: 6,
  gridironPass: 12,
  gridironSnap: 52,
};
