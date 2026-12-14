import { AutoMovieCoreVector3 } from "@automovie/core";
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
      AutoMovieCoreVector3.length(child.rest.translation) >
        AutoMovieCoreVector3.length(far.rest.translation)
        ? child
        : far,
    undefined,
  );
}
