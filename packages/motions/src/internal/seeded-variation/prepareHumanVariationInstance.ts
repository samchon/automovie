import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { prepareHumanVariationDrawNormals } from "./prepareHumanVariationDrawNormals";

/**
 * The instance's draw of a quantity: a truncated standard normal keyed by the
 * film's seed, the performer, the action, its instance, the key and the index
 * (a repeat, or a submovement).
 */
export function prepareHumanVariationInstance(
  context: IAutoMovieMotionHumanActionContext,
  key: string,
): (index: number) => number {
  const normals: ReturnType<typeof prepareHumanVariationDrawNormals> =
    prepareHumanVariationDrawNormals(1);
  return (index: number): number =>
    normals({
      random: context.random(`variation/${key}/${index}`),
      index: 0,
    })[0]!;
}
