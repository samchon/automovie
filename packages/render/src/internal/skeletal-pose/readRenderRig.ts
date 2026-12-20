import type { IAutoMovieCompilerMotion } from "@automovie/compiler";

/** Refuse a failed sample before any of its channels reach Three. */
export function readRenderRig(
  reader: IAutoMovieCompilerMotion.IRigReader,
  input: IAutoMovieCompilerMotion.IRigPose,
): IAutoMovieCompilerMotion.IRigSample {
  const result: ReturnType<typeof reader.read> = reader.read(input);
  if (!result.success)
    throw new Error(result.errors.map((error) => error.reason).join(" "), { cause: result.errors });
  return result.value;
}
