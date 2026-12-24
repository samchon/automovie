import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";

/** A count of zero for every level of detail that a population can draw. */
export function noneVisible(
  levels: readonly Pick<IAutoMovieCompiledFormationLod, "tier">[],
): Record<IAutoMovieCompiledFormationLod["tier"], number> {
  return Object.fromEntries(
    levels.map(({ tier }): [string, number] => [tier, 0]),
  );
}
