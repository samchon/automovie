import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type { IAutoMovieMotion } from "@automovie/interface";

/** Give each reader its own sampler and report preparation refusal only when sampled. */
export function prepareDeferredMotionSampler(
  motion: IAutoMovieMotion,
): ReturnType<typeof AutoMovieCoreMotionSampling.prepareSampleMotion> {
  try {
    return AutoMovieCoreMotionSampling.prepareSampleMotion(motion);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
