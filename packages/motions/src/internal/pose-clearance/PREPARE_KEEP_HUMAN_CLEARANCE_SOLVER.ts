import { AutoMovieCoreMotionChain } from "@automovie/core";
import type { IAutoMovieMotionChainFabrik } from "@automovie/interface";

/**
 * The FABRIK budget for fitting a clearance key: the engine's key-fit pass
 * count and reach tolerance.
 */
export const PREPARE_KEEP_HUMAN_CLEARANCE_SOLVER: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: AutoMovieCoreMotionChain.AIM_ITERATIONS,
  tolerance: AutoMovieCoreMotionChain.REACH_TOLERANCE,
};
