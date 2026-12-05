import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import {
  prepareHumanVariationDrawUniforms,
} from "./prepareHumanVariationDrawUniforms";

/** Two authored surface coordinates drawn uniformly over a disc. */
export function drawHumanVariationDisc(
  series: IAutoMovieMotionHumanActionContext.ISeries,
  radius: number,
): readonly [number, number] {
  const [radial, angular] = prepareHumanVariationDrawUniforms(2)(series);
  const distance: number = radius * Math.sqrt(radial!);
  const angle: number = 2 * Math.PI * angular!;
  return [distance * Math.cos(angle), distance * Math.sin(angle)];
}
