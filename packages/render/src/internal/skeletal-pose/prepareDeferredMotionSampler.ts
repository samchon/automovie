import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieMotion } from "@automovie/interface";

/** Give each reader its own sampler and report preparation refusal only when sampled. */
export function prepareDeferredMotionSampler(
  motion: IAutoMovieMotion,
): ReturnType<typeof AutoMovieGeometryMotionSampling.prepareSampleMotion> {
  try {
    return AutoMovieGeometryMotionSampling.prepareSampleMotion(motion);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
