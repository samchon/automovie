import type { IAutoMovieCompilerMotion } from "@automovie/interface";

import { statelessMotion } from "../compiler-services/statelessMotion";

/** Retain only the independent rig reader across draws and shape changes. */
export function prepareRenderRig(
  input: IAutoMovieCompilerMotion.IRig,
): IAutoMovieCompilerMotion.IRigReader {
  const result: ReturnType<IAutoMovieCompilerMotion["query"]["prepareRig"]> =
    statelessMotion().query.prepareRig(input);
  if (!result.success)
    throw new Error(result.errors.map((error) => error.reason).join(" "), { cause: result.errors });
  return result.value;
}
