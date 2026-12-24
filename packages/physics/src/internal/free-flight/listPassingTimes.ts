import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/** Doublings of the time that are searched below and above the first guess. */
const OCTAVES: number = 6;

/** Times that are read for each doubling. Two that pass within one eighth of a doubling count as one. */
const STEPS: number = 4;

/** Share of a time to which it is found. */
const FINE: number = 1 / 1_073_741_824;

/**
 * List the times of a flight at which it comes nearest to a place on its way.
 *
 * Each time that a flight to one place may last asks for another begin, and so leads by another way. How
 * near that way comes to a second place is read at times that grow by a fixed share. Between the
 * neighbours of each least one the time is then found by a search for the minimum, which also finds a
 * place that is only touched. The range and the steps are a guess: it reaches from a sixty-fourth to 64 times
 * the first guess.
 *
 * @param guess Seconds, above 0.
 * @param read How near the flight that lasts so long comes to the place, metres.
 * @returns In rising order of the seconds.
 */
export function listPassingTimes(
  guess: number,
  read: (seconds: number) => number,
): readonly { readonly seconds: number; readonly distance: number }[] {
  const times: readonly number[] = Array.from(
    { length: 2 * OCTAVES * STEPS + 1 },
    (_, step) => guess * Math3.pow(2, step / STEPS - OCTAVES),
  );
  const values: readonly number[] = times.map(read);
  return times.flatMap((seconds, index) => {
    if (index === 0 || index + 1 === times.length) return [];
    // Of equal neighbours the first one counts.
    if (
      !(values[index] < values[index - 1] && values[index] <= values[index + 1])
    )
      return [];
    const { at, value } = Math3.bracketedMinimum(read, times[index - 1], times[index + 1], FINE * seconds);
    return value <= values[index] ? [{ seconds: at, distance: value }] : [{ seconds, distance: values[index] }];
  });
}
