import type { IAutoMovieInspectionPass } from "@automovie/interface";

import { describeRenderPasses } from "../render-passes/describeRenderPasses";

/**
 * Validate a requested pass list and fold repeats, keeping each pass at its
 * first position.
 *
 * Throws `unknown guide pass "<name>"` for an id that is not one of `offered`,
 * the built-in passes when absent. `planGuidePassOutputs` and the chunked
 * sequence planner both normalize through it, so a request means the same pass
 * order everywhere.
 */
export function normalizeGuidePasses(
  passes: readonly string[],
  offered: readonly IAutoMovieInspectionPass[] = describeRenderPasses(),
): string[] {
  for (const pass of passes)
    if (
      !offered.some(({ id }: IAutoMovieInspectionPass): boolean => id === pass)
    )
      throw new Error(`unknown guide pass "${pass}"`);
  return [...new Set(passes)];
}
