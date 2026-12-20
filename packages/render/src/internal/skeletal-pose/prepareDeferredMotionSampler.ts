import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMotion, IAutoMovieMotionSample } from "@automovie/interface";

/** Report clip admission failures on first use, as required by the player. */
export function prepareDeferredMotionSampler(
  motion: IAutoMovieMotion,
): (seconds: number) => IAutoMovieMotionSample {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const prepared: ReturnType<typeof compiler.motion.preparePlayback> =
      compiler.motion.preparePlayback(motion);
    return (seconds: number): IAutoMovieMotionSample => {
      if (!prepared.success)
        throw new Error(prepared.errors.map((error) => error.reason).join(" "), { cause: prepared.errors });
      const result: ReturnType<typeof prepared.value.read> = prepared.value.read(seconds);
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join(" "), { cause: result.errors });
      return result.value;
    };
  } finally {
    compiler.close();
  }
}
