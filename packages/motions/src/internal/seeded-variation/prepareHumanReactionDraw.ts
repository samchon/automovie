import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRandom,
} from "@automovie/interface";

import { prepareHumanReactionSeconds } from "./prepareHumanReactionSeconds";
import { prepareHumanVariationDrawNormals } from "./prepareHumanVariationDrawNormals";

/**
 * Prepare a positive reaction time in seconds from one stream.
 *
 * The reader takes the first component at repeat zero.
 */
export function prepareHumanReactionDraw(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): (random: IAutoMovieRandom) => number {
  const duration: (z: number) => number = prepareHumanReactionSeconds(
    skill,
    range,
  );
  const normals: ReturnType<typeof prepareHumanVariationDrawNormals> =
    prepareHumanVariationDrawNormals(1);
  return (random: IAutoMovieRandom): number =>
    duration(normals({ random, index: 0 })[0]!);
}
