import type { IAutoMovieRandom } from "@automovie/interface";

/**
 * Where in the transport the aperture peaks: a seeded share in Jeannerod's 60
 * to 70 % band.
 * Parameter random: The draw stream.
 * Returns: The share.
 */
export function readPrehensionPeak(random: IAutoMovieRandom): number {
  return 0.6 + 0.1 * random.float(0);
}
