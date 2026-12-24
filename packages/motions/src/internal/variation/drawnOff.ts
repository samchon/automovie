import type { IAutoMovieNumberDrawn } from "@automovie/interface";

/**
 * One of the two draws that together make a deviation: what belongs to the body, or what belongs
 * to the occasion. Each has half of the variance and is cut at two of its deviations.
 *
 * It has no seed of its own. A manner of the body gives one, and without it nothing is drawn.
 *
 * @param deviation Standard deviation of both together, in the unit of the number.
 * @param key Tells the draw from others of the same statement or body.
 */
export function drawnOff(
  deviation: number,
  per: IAutoMovieNumberDrawn["per"],
  key: string,
): IAutoMovieNumberDrawn {
  const own: number = deviation * Math.SQRT1_2;
  return {
    type: "drawn",
    law: "normal",
    mean: 0,
    deviation: own,
    most: 2 * own,
    per,
    key,
  };
}
