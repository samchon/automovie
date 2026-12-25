import type { IAutoMovieNumberDrawn, IAutoMovieStagingNumber } from "@automovie/interface";

/**
 * One of the two draws that together make a deviation: what belongs to the body, or what belongs
 * to the occasion. It is cut at the stated number of its deviations (2 when absent). Without a
 * share nothing is drawn.
 *
 * It has no seed of its own. A manner of the body gives one, and without it nothing is drawn.
 *
 * @param deviation Standard deviation of both together, in the unit of the number.
 * @param share Its part of the variance of both, from 0 to 1.
 * @param key Tells the draw from others of the same statement or body.
 * @param cut Standard deviations at which the draw is cut off. 2 when absent.
 */
export function drawnOff(
  deviation: number,
  share: number,
  per: IAutoMovieNumberDrawn["per"],
  key: string,
  cut: number = 2,
): IAutoMovieStagingNumber {
  const own: number = deviation * Math.sqrt(share);
  if (own === 0) return 0;
  return {
    type: "drawn",
    law: "normal",
    mean: 0,
    deviation: own,
    most: cut * own,
    per,
    key,
  };
}
