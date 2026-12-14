import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { prepareHumanSampledTrajectory } from "../posture-curves/sampling/prepareHumanSampledTrajectory";
import { TRAJECTORY_STEP } from "./TRAJECTORY_STEP";

/**
 * Fit a value a law computes at seconds as a prepared trajectory, so later reads
 * are a closed form instead of a recomputation.
 */
export function poseTrajectory(
  props: IAutoMovieMotionHumanPose.ITrajectory,
): (t: number) => number[] {
  return prepareHumanSampledTrajectory({
    start: props.start,
    end: props.end,
    sample: props.sample,
    tolerance: {
      kind: "absolute",
      absolute: props.tolerance ?? AutoMovieCoreFilmTolerance.REFINEMENT,
    },
    step: props.step ?? TRAJECTORY_STEP,
    ...(props.marks === undefined ? {} : { marks: props.marks }),
    ...(props.breaks === undefined ? {} : { breaks: props.breaks }),
  });
}
