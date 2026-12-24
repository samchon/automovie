import type { IAutoMovieMotionStance } from "../../primitives/act/IAutoMovieMotionStance";

/** The stance of a part whose act states it, or of a contact that already stands. */
export const UNSTATED: IAutoMovieMotionStance = {
  bearings: [],
  balanced: [],
  root: null,
  named: [],
  joints: [],
  free: [],
};
