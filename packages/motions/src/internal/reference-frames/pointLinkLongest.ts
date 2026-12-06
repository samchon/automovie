import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieBone } from "@automovie/interface";

/**
 * The child a link reaches farthest to at rest, the first of equal ones; none
 * for a terminal link.
 */
export function pointLinkLongest(
  children: readonly IAutoMovieBone[],
): IAutoMovieBone | undefined {
  return children.reduce(
    (
      far: IAutoMovieBone | undefined,
      child: IAutoMovieBone,
    ): IAutoMovieBone | undefined =>
      far === undefined ||
      AutoMovieEngineVector3.length(child.rest.translation) >
        AutoMovieEngineVector3.length(far.rest.translation)
        ? child
        : far,
    undefined,
  );
}
