/** Push on a strip without an end. */
const STRIP: number = 2;

/**
 * Find the push of a stream that meets a rectangular plate squarely, from its two sides.
 *
 * `1.11 + 0.02 (a / b + b / a)`, up to the 2 of a strip without an end: 1.15 for a square,
 * 1.31 for 1 : 10. The order of the sides does not matter.
 *
 * @param a One side, in any unit.
 * @param b The other side, in the same unit.
 * @returns Multiple of half the density times the squared speed and the area.
 * @reference [Forces and Moments on Flat Plates of Small Aspect Ratio](https://doi.org/10.3390/en8042438): the relation of ESDU 70015 for the two sides, which it compares with measurements.
 */
export function pushOfPlate(a: number, b: number): number {
  const [short, long]: [number, number] = a < b ? [a, b] : [b, a];
  if (!(short > 0)) return STRIP;
  return Math.min(STRIP, 1.11 + 0.02 * (long / short + short / long));
}
