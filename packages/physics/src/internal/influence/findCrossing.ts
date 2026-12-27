import { AutoMovieGeometryMath } from "@automovie/geometry";

/** A second with the value that was read there. */
type Reading = readonly [second: number, value: number];

/** Greatest time between both sides, `2^-30` seconds. No force moves anything by a visible way in it. */
const WIDTH: number = 1 / 1_073_741_824;

/**
 * Find where a value changes between above 0 and not above it.
 *
 * The bracket shrinks by the secants of the shared root search, and by halves where a jump leaves
 * them slow. Both of its ends were read, so whoever writes what happens before and behind the change
 * reads each side on its own side.
 *
 * @param from A reading on one side.
 * @param to A later one on the other side.
 * @returns The last second that was read on the first side and the first one that was read on the other.
 */
export function findCrossing(
  value: (second: number) => number,
  from: Reading,
  to: Reading,
): readonly [before: number, after: number] {
  let [before]: Reading = from;
  let [after]: Reading = to;
  const above: boolean = to[1] > 0;
  const read = (second: number): number => {
    const found: number = second === from[0]
      ? from[1]
      : second === to[0]
        ? to[1]
        : value(second);
    if (found > 0 === above) after = second;
    else before = second;
    // 0 is not above, so it is no place at which the search may end.
    return found === 0 ? -Number.MIN_VALUE : found;
  };
  AutoMovieGeometryMath.bracketedRootSearch(
    read,
    from[0],
    to[0],
    WIDTH,
    SECANTS,
  );
  while (after - before > WIDTH) {
    const middle: number = (before + after) / 2;
    if (middle <= before || middle >= after) break;
    read(middle);
  }
  return [before, after];
}

/**
 * Secants after which the rest is halved. They close in faster than halves beside a zero that is passed at
 * a slope, and a jump gives them nothing to go by. Halving a second takes 30 readings to the width.
 */
const SECANTS: number = 32;
