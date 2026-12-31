import { AutoMovieGeometryMath } from "@automovie/geometry";

import { cylinderSpread } from "./cylinderSpread";

/**
 * Find the first even count of sides whose prism stands out of a cylinder by no more than a spread.
 *
 * A prism of `n` sides stands out by `radius (1 / cos(pi / n) - 1)`, so the half angle of its widest side has the
 * tangent `sqrt(spread / (2 radius + spread))`. The rounding of the stored prism may move that count by one pair of
 * sides, which its own excess decides.
 *
 * @param out The excess of a prism with rounding, by its count.
 */
export function cylinderSides(
  radius: number,
  spread: number,
  out: (sides: number) => number = (sides) => cylinderSpread(radius, sides),
): { readonly sides: number; readonly excess: number } {
  const evenFor = (room: number): number => {
    const angle: number = 2 * AutoMovieGeometryMath.atan2(Math.sqrt(room), Math.sqrt(2 * radius + room));
    return angle > 0
      ? Math.max(LEAST, 2 * Math.ceil(Math.PI / (2 * angle)))
      : LEAST;
  };
  const least: number = ROUNDING * radius;
  const sides: number = evenFor(Math.max(spread, least));
  const excess: number = out(sides);
  if (excess <= spread) {
    if (sides === LEAST) return { sides, excess };
    const fewer: number = out(sides - 2);
    return fewer <= spread
      ? { sides: sides - 2, excess: fewer }
      : { sides, excess };
  }
  const more: number = out(sides + 2);
  if (more <= spread) return { sides: sides + 2, excess: more };
  // Here the spread is hardly above what rounding adds to the excess, so that is taken out of it first.
  const rest: number = evenFor(Math.max(spread - least, least));
  if (rest === sides) return { sides, excess };
  if (rest === sides + 2) return { sides: rest, excess: more };
  return { sides: rest, excess: out(rest) };
}

/** Fewest sides of a prism around a cylinder. */
const LEAST: number = 4;

/**
 * Least share of the radius at which a spread is asked, four units in the last place. The allowance
 * of the stored prism is larger, so the excess of the returned count can exceed a spread that small.
 */
const ROUNDING: number = 4 * Number.EPSILON;
