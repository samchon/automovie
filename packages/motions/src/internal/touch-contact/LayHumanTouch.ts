import type { AutoMovieHumanSide, IAutoMovieMotionTarget } from "@automovie/interface";
import type { IHumanTouchLaid } from "./IHumanTouchLaid";

/**
 * Each hand's lay, given the hand and its target (`lay`).
 */
export type LayHumanTouch = (
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionTarget,
) => IHumanTouchLaid;
