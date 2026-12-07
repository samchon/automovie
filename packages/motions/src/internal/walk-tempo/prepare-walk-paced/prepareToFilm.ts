import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/**
 * The first film second at which the clock has reached a plan second.
 */
export function prepareToFilm(
  step: number,
  clock: readonly number[],
): (planned: number) => number {
  const last: number = clock.length - 1;
  const reached: (planned: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      last,
      (index: number): number => clock[index]!,
    );
  return (planned: number): number => {
    if (planned <= clock[0]!) return 0;
    const high: number = reached(planned);
    const low: number = high - 1;
    const span: number = clock[high]! - clock[low]!;
    return (
      (low + (span < 1e-12 ? 1 : Math.min(1, (planned - clock[low]!) / span))) *
      step
    );
  };
}
