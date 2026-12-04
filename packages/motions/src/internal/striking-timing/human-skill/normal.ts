import type { IAutoMovieRandom } from "@automovie/interface";

/**
 * A standard normal draw from a stream index pair (Box-Muller transform).
 * Parameter random: The stream.
 * Parameter index: The first of the two indices it reads.
 * Returns: A draw from N(0, 1).
 */
export function normal(random: IAutoMovieRandom, index: number): number {
  const u: number = Math.max(1e-12, random.float(index));
  const v: number = random.float(index + 1);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
