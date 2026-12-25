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
  if (!Number.isFinite(length)) return Infinity;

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
      const unitGravity: IAutoMovieVector3 = {
        x: gravity.x / gNorm,
        y: gravity.y / gNorm,
        z: gravity.z / gNorm,
      };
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

  const absRise: number = Math.abs(rise);
  if (wide === 0) return length > absRise ? Infinity : 0;
  if (!Number.isFinite(absRise) || !Number.isFinite(wide)) return 0;

  // Rescale (length, |rise|, wide) by an exact common power of two into
  // [2^-256, 2^256] so (L - v)(L + v) neither overflows nor underflows and
  // retains every significand bit.
  let scaledLength: number = length;
  let scaledRise: number = absRise;
  let scaledWide: number = wide;
  let scale: number = Math.max(scaledLength, scaledRise, scaledWide);
  while (scale > UPPER_THRESHOLD) {
    scaledLength *= SCALE_DOWN;
    scaledRise *= SCALE_DOWN;
    scaledWide *= SCALE_DOWN;
    scale *= SCALE_DOWN;
  }
  while (scale < LOWER_THRESHOLD) {
    scaledLength *= SCALE_UP;
    scaledRise *= SCALE_UP;
    scaledWide *= SCALE_UP;
    scale *= SCALE_UP;
  }

  const diff: number = scaledLength - scaledRise;
  if (!(diff > 0)) return 0;
  const horizontalArc: number = Math.sqrt(diff * (scaledLength + scaledRise));
  const rawSlack: number = horizontalArc / scaledWide - 1;
  if (!(rawSlack > 0)) return 0;
  // Round outward so the returned value strictly upper-bounds vertex curvature.
  const slack: number = rawSlack * (1 + 4 * Number.EPSILON);
  const uSquared: number =
    slack > 1e150
      ? Math.sqrt(120) * Math.sqrt(slack)
      : (120 * slack) / (Math.sqrt(100 + 120 * slack) + 10);
  const u: number = Math.sqrt(uSquared);
  return (2 * u * (1 + 2 * Number.EPSILON)) / wide;
}

const UPPER_THRESHOLD: number = AutoMovieGeometryMath.pow(2, 256);
const LOWER_THRESHOLD: number = AutoMovieGeometryMath.pow(2, -256);
const SCALE_DOWN: number = AutoMovieGeometryMath.pow(2, -512);
const SCALE_UP: number = AutoMovieGeometryMath.pow(2, 512);
