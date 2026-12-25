import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/**
 * Bound the greatest curvature of a hanging inextensible catenary without
 * bending stiffness between two anchor points.
 *
 * A catenary of length `L` across horizontal span `w` and vertical rise `v`
 * satisfies `√(L² − v²) / w = sinh(u) / u`, with greatest curvature `2 u / w`
 * at its vertex. Because `1 + u² / 6 + u⁴ / 120 <= sinh(u) / u` for `u >= 0`,
 * the positive root of `u⁴ / 120 + u² / 6 = s` bounds `u` from above:
 * `u² = √(100 + 120 s) − 10`.
 *
 * Returns `0` on a taut cord and `Infinity` where the cord hangs folded over
 * zero horizontal span.
 *
 * @reference Meriam and Kraige, Engineering Mechanics: Statics, 8th ed., Wiley,
 *   Ch. 5: inextensible hanging cable catenary equation and vertex curvature.
 */
export function catenaryCurvatureBound(
  props: AutoMoviePhysicsCordMechanics.ICatenaryProps,
): number {
  const { from, to, length, gravity } = props;
  if (!(length > 0)) return 0;

  let rise: number;
  let wide: number;
  if (gravity === undefined) {
    rise = to.y - from.y;
    wide = AutoMovieGeometryMath.hypot(to.x - from.x, to.z - from.z);
  } else {
    const gNorm: number = AutoMovieGeometryMath.hypot(
      gravity.x,
      gravity.y,
      gravity.z,
    );
    if (!(gNorm > 0) || !Number.isFinite(gNorm)) {
      rise = to.y - from.y;
      wide = AutoMovieGeometryMath.hypot(to.x - from.x, to.z - from.z);
    } else {
      const unitGravity: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
        gravity,
        1 / gNorm,
      );
      const delta: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        to,
        from,
      );
      rise = AutoMovieGeometryVector3.dot(delta, unitGravity);
      const across: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        delta,
        unitGravity,
        -rise,
      );
      wide = AutoMovieGeometryMath.hypot(across.x, across.y, across.z);
    }
  }

  if (wide === 0) return length > Math.abs(rise) ? Infinity : 0;
  const slack: number =
    Math.max(
      1,
      Math.sqrt(Math.max(0, length * length - rise * rise)) / wide,
    ) - 1;
  return (2 * Math.sqrt(Math.sqrt(100 + 120 * slack) - 10)) / wide;
}
