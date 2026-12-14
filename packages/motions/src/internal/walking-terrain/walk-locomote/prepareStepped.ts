import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Whether a swing landing at a second is a flight gait's step in place.
 */
export function prepareStepped(
  walked: readonly number[],
): (side: AutoMovieHumanSide, on: number) => boolean {
  const from: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
      walked.length,
      (index: number): number => walked[index]!,
    );
  return (_side: AutoMovieHumanSide, on: number): boolean =>
    walked[from(on)] === on;
}
