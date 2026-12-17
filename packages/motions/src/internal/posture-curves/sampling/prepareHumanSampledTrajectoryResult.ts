import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IPrepareHumanSampledTrajectoryProps,
} from "./IPrepareHumanSampledTrajectoryProps";
import {
  humanSampledTrajectoryClock as clock,
} from "./humanSampledTrajectoryClock";
import {
  prepareHumanSampledTrajectoryLayResult as layResult,
} from "./prepareHumanSampledTrajectoryLayResult";

/** Prepare a trajectory whose exact samples can decline with a finding. */
export function prepareHumanSampledTrajectoryResult(
  props: Omit<IPrepareHumanSampledTrajectoryProps, "sample"> & {
    sample(
      t: number,
    ): IAutoMovieResult<readonly number[], IAutoMovieMotionError, null>;
  },
): IAutoMovieResult<(t: number) => number[], IAutoMovieMotionError, null> {
  return layResult(props, clock(props));
}
