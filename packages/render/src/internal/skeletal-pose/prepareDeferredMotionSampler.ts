import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotion } from "@automovie/interface";

/** Give each reader its own sampler and report preparation refusal only when sampled. */
export function prepareDeferredMotionSampler(
  motion: IAutoMovieMotion,
): ReturnType<typeof AutoMovieEngineMotionSampling.prepareSampleMotion> {
  try {
    return AutoMovieEngineMotionSampling.prepareSampleMotion(motion);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
