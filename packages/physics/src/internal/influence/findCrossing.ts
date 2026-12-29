import { AutoMovieGeometryMath } from "@automovie/geometry";

/** A second with the value that was read there. */
type Reading = readonly [second: number, value: number];

/**
 * Default time resolution (`2^-30` s ≈ 0.93 nanoseconds) when no caller time tolerance is passed.
 * Preserves sub-nanosecond crossing knots for piecewise-cubic right endpoints and event seconds.
 */
const DEFAULT_WIDTH: number = 1 / 1_073_741_824;

/**
 * Find where a value changes between above 0 and not above it.
 *
 * The bracket shrinks by the secants of the shared root search, and by halves where a jump leaves
 * them slow. Both of its ends were read, so whoever writes what happens before and behind the change
 * reads each side on its own side.
 *
 * @param from A reading on one side.
 * @param to A later one on the other side.
 * @param width Allowed time bracket in seconds (defaults to {@link DEFAULT_WIDTH}).
 * @returns The last second that was read on the first side and the first one that was read on the other.
 */
export function findCrossing(
  value: (second: number) => number,
  from: Reading,
  to: Reading,
  width: number = DEFAULT_WIDTH,
): readonly [before: number, after: number] {
  let [before]: Reading = from;
  let [after]: Reading = to;
  const limit: number = width > 0 ? width : DEFAULT_WIDTH;
  if (after - before <= limit) return [before, after];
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
  // When one bracket endpoint is already at or within machine precision of 0 (e.g. a
  // smooth root refined in an earlier stage), probe immediately across it so the Illinois
  // inward guard (`tolerance / 2`) does not step away from the already-found zero.
  const absFrom: number = Math.abs(from[1]);
  const absTo: number = Math.abs(to[1]);
  if (absFrom <= NEAR_ZERO_SHARE * absTo) {
    const near: number = Math.max(
      AutoMovieGeometryMath.adjacentFloat64(before, true),
      before + NEAR_ZERO_SHARE * (after - before),
    );
    if (near > before && near < after) read(near);
  } else if (absTo <= NEAR_ZERO_SHARE * absFrom) {
    const near: number = Math.min(
      AutoMovieGeometryMath.adjacentFloat64(after, false),
      after - NEAR_ZERO_SHARE * (after - before),
    );
    if (near > before && near < after) read(near);
  }
  if (after - before <= limit) return [before, after];
  AutoMovieGeometryMath.bracketedRootSearch(
    read,
    before,
    after,
    limit,
    SECANTS,
  );
  for (let round: number = 0; round < MAX_BISECTIONS && after - before > limit; ++round) {
    const middle: number = (before + after) / 2;
    if (middle <= before || middle >= after) break;
    read(middle);
  }
  return [before, after];
}

/** Relative endpoint magnitude threshold identifying a near-exact zero on one bracket side. */
const NEAR_ZERO_SHARE: number = 1e-13;

/** Secants before bounded bisection fallback on discontinuous jumps. */
const SECANTS: number = 24;

/** Maximum fallback bisection rounds so discontinuous brackets always terminate. */
const MAX_BISECTIONS: number = 64;
