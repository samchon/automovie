import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_VARIATION_DISC_UNIFORMS } from "./HUMAN_VARIATION_DISC_UNIFORMS";

/** Two authored surface coordinates drawn uniformly over a disc. */
export function drawHumanVariationDisc(
  series: IAutoMovieMotionHumanActionContext.ISeries,
  radius: number,
): readonly [number, number] {
  const [radial, angular] = HUMAN_VARIATION_DISC_UNIFORMS(series);
  const distance: number = radius * Math.sqrt(radial!);
  const angle: number = 2 * Math.PI * angular!;
  return [distance * Math.cos(angle), distance * Math.sin(angle)];
}
