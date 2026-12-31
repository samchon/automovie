import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";

/** Never exceed the allowed travel, even when phase addition rounds up. */
export function stepTo(phase: number, gap: number, speed: number, tight = false): number {
  if (!(gap > 0) || speed === Infinity) return phase;
  const span = gap / speed;
  if (span > 1) return 1;
  if (!span) return phase;
  // Only a possible direct hit needs the last bit of the quotient.
  const sign = tight ? AutoMovieGeometryBinary64Operations.binary64SumProductsSign(
    [[span, speed], [-gap]],
  ) : undefined;
  const safe = sign === 0 || sign === -1 ? span : AutoMovieGeometryMath.adjacentFloat64(span, false);
  return Math.min(1, -upperSum(-phase, -safe));
}
