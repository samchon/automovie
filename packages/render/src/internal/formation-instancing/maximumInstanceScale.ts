import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieInstanceVariation,
} from "@automovie/interface";

/**
 * The largest axis scale any slot of one set can reach.
 *
 * An explicit block states each slot's scale outright, so its own transforms
 * are the answer and the seeded ranges never apply. The reduction is a loop
 * rather than a spread because a set may declare a hundred thousand explicit
 * transforms, and spreading three hundred thousand arguments into `Math.max`
 * exceeds the engine's argument limit and throws instead of measuring.
 */
export function maximumInstanceScale(
  instanceSet: IAutoMovieCompiledInstanceSet,
): number {
  if (instanceSet.layout.kind === "explicit") {
    let maximum: number = Number.EPSILON;
    for (const transform of instanceSet.layout.transforms)
      maximum = Math.max(
        maximum,
        transform.scale.x,
        transform.scale.y,
        transform.scale.z,
      );
    return maximum;
  }
  const range: IAutoMovieInstanceVariation.IScale3 | undefined =
    instanceSet.variation.scale3;
  return range === undefined
    ? instanceSet.variation.scale.max
    : Math.max(range.max.x, range.max.y, range.max.z);
}
