import type { IAutoMovieRandom } from "@automovie/interface";

/**
 * A manner's seeded factor on one quantity: 1 without variation, otherwise
 * 1 plus a uniform draw within the bound the skill sets, scaled by the
 * variation. The bound runs from the novice's at skill 0 to the elite's at
 * skill 1.
 *
 * @param variation The manner's variation, 0 to 1.
 * @param bounds The greatest offset, a share, for a novice and for an elite.
 * @param skill The governing skill, 0 to 1.
 * @param random The manner's stream; read at `index` only with variation.
 * @param index The draw's index on the stream.
 * @returns The factor.
 */
export function readMotionMannerOffset(
  variation: number,
  bounds: readonly [number, number],
  skill: number,
  random: IAutoMovieRandom,
  index: number,
): number {
  return variation === 0
    ? 1
    : 1 +
        variation *
          (bounds[0] + (bounds[1] - bounds[0]) * skill) *
          (2 * random.float(index) - 1);
}
