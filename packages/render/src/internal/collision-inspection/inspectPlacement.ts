import type { IAutoMovieCompilerInspection } from "@automovie/interface";

import { statelessMotion } from "../compiler-services/statelessMotion";

/** Keep the compiler alive through the complete observation of a placed surface. */
export function inspectPlacement<T>(
  read: (inspection: IAutoMovieCompilerInspection) => T,
): T {
  return read(statelessMotion().audit.inspection);
}
