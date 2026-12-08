import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "../reference-frames/IDENTITY";

/**
 * A carry that leaves everything where it is.
 */
export function prepareStillStairsCarry(): IAutoMovieMotionHumanSupportCarry.ICarry {
  return {
    point: (p: IAutoMovieVector3): IAutoMovieVector3 => p,
    turn: IDENTITY,
    yaw: 0,
  };
}
