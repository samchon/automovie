import type {
  IAutoMovieCompilerMotion,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import { statelessMotion } from "../compiler-services/statelessMotion";

/** Report clip admission failures on first use, as required by the player. */
export function prepareDeferredMotionSampler(
  motion: IAutoMovieMotion,
): (seconds: number) => IAutoMovieMotionSample {
  const prepared: ReturnType<IAutoMovieCompilerMotion["query"]["preparePlayback"]> =
    statelessMotion().query.preparePlayback(motion);
  return (seconds: number): IAutoMovieMotionSample => {
    if (!prepared.success)
      throw new Error(prepared.errors.map((error) => error.reason).join(" "), { cause: prepared.errors });
    const result: ReturnType<typeof prepared.value.read> = prepared.value.read(
      seconds,
    );
    if (!result.success)
      throw new Error(result.errors.map((error) => error.reason).join(" "), { cause: result.errors });
    return result.value;
  };
}
