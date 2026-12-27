import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearancePair } from "./IClearancePair";
import { boundPairWidth } from "./boundPairWidth";
import { placePoint } from "./placePoint";
import { turnDirection } from "./turnDirection";

/**
 * Bound the gap across the line on which the centres pass each other.
 *
 * In the common carrier let the vector between centres be p + t v. At closest approach
 * it is perpendicular to v, so t = -(p · v) / (v · v). With fixed axes and steady slides
 * the whole hull has constant width along that direction. The centres only choose the
 * direction. The two actual hulls must still prove the gap there.
 *
 * @returns Negative infinity if the closest point is outside the span or gives no direction.
 */
export function boundPassingWidth(
  pair: IClearancePair,
  from: Float64Array,
  to: Float64Array,
  direction: Float64Array,
  scratch: Float64Array,
): number {
  const { a, b, common } = pair;
  between(from);
  const x: number = direction[0]!, y: number = direction[1]!, z: number = direction[2]!;
  between(to);
  if (common >= 0) {
    turnDirection(
      to,
      7 * common,
      -1,
      direction[0]!,
      direction[1]!,
      direction[2]!,
      scratch,
    );
    turnDirection(
      from,
      7 * common,
      1,
      scratch[0]!,
      scratch[1]!,
      scratch[2]!,
      direction,
    );
  }
  const dx: number = direction[0]! -
    x, dy: number = direction[1]! -
    y, dz: number = direction[2]! -
    z;
  const square: number = dx * dx + dy * dy + dz * dz;
  const along: number = -(x * dx + y * dy + z * dz);
  if (!(0 < along && along < square)) return -Infinity;
  const t: number = along / square;
  const nx: number = x +
    t * dx, ny: number = y +
    t * dy, nz: number = z +
    t * dz;
  const length: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
  if (!(length > 0)) return -Infinity;
  direction[0] = nx / length;
  direction[1] = ny / length;
  direction[2] = nz / length;
  return boundPairWidth(pair, direction, from, to, scratch);

  function between(places: Float64Array): void {
    placePoint(places, 7 * a.link, a.ball, 0, scratch);
    placePoint(places, 7 * b.link, b.ball, 0, direction);
    direction[0]! -= scratch[0]!;
    direction[1]! -= scratch[1]!;
    direction[2]! -= scratch[2]!;
  }
}
