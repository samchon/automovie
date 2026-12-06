import { AutoMovieEngineMotionChain } from "@automovie/engine";
import type { IAutoMovieMotionChainFabrik } from "@automovie/interface";

/**
 * The FABRIK budget for fitting a clearance key: the engine's key-fit pass
 * count and reach tolerance.
 */
export const PREPARE_KEEP_HUMAN_CLEARANCE_SOLVER: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: AutoMovieEngineMotionChain.AIM_ITERATIONS,
  tolerance: AutoMovieEngineMotionChain.REACH_TOLERANCE,
};
