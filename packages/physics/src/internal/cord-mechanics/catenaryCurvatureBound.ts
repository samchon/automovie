import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";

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
): IAutoMovieStagingResult<number> {
  const { from, to, length, gravity } = props;
  const producer: string = "AutoMoviePhysicsCordMechanics.catenaryCurvature";
  const delta: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  const distance: number = AutoMovieGeometryMath.hypot(
    delta.x,
    delta.y,
    delta.z,
  );
  const scale: number = gravity === undefined
    ? 1
    : Math.max(Math.abs(gravity.x), Math.abs(gravity.y), Math.abs(gravity.z));
  const errors: IFinding[] = [];
  const warnings: IFinding[] = [];
  // Subtracting opposite anchor coordinates can overflow.
  if (distance >= 0 && distance < Infinity) {
    if (length >= 0 && length < distance)
      errors.push(createFinding(
        producer, "conflict", length, `at least ${distance} m between anchors`,
        `An inextensible cord of ${length} m cannot span ${distance} m.`,
        "Lengthen the cord or move the anchors closer together.",
      ));
  } else
    errors.push(createFinding(
      producer, "range", null, "a representable anchor distance",
      "The anchor distance exceeds the range of the catenary calculation.",
      "Check both anchor positions and their units.",
    ));
  const validLength: boolean = length >= 0 && length < Infinity;
  if (!validLength)
    errors.push(createFinding(
      producer, "range", length, "a nonnegative length in m",
      `The cord length is ${length} m.`, "Supply a nonnegative cord length.",
    ));
  const directed: boolean = scale > 0 && scale < Infinity;
  if (gravity === undefined)
    warnings.push(createFinding(
      producer, "missing", null, "a gravity direction",
      "The catenary assumes the Y axis is vertical.", "Supply the gravity vector.",
    ));
  else if (!directed)
    errors.push(createFinding(
      producer, "range", scale, "a nonzero gravity vector",
      `A maximum gravity component of ${scale} m/s² gives no vertical direction.`,
      "Supply a gravity vector with a defined direction.",
    ));
  const findings = warnings.length === 0 ? {} : { warnings };
  if (errors.length > 0)
    return { success: false, value: null, errors, ...findings };
  if (length === distance) return { success: true, value: 0, ...findings };

  const vertical: IAutoMovieVector3 = gravity === undefined
    ? { x: 0, y: 1, z: 0 }
    : AutoMovieGeometryVector3.normalize({
        x: gravity.x / scale,
        y: gravity.y / scale,
        z: gravity.z / scale,
      });
  const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
    delta,
    vertical,
  );
  const wide: number = AutoMovieGeometryMath.hypot(
    across.x,
    across.y,
    across.z,
  );
  if (wide === 0) return { success: true, value: Infinity, ...findings };
  const value: number = curvatureOf(length, distance, wide);
  // A finite horizontal span can still give an overflowing curvature.
  if (value > 0 && value < Infinity)
    return { success: true, value, ...findings };
  return {
    success: false,
    value: null,
    ...findings,
    errors: [
      createFinding(
        producer,
        "range",
        null,
        "a representable curvature for a slack span",
        "The span cannot resolve the curvature at this numerical scale.",
        "Check the span and cord length.",
      ),
    ],
  };
}

function curvatureOf(length: number, distance: number, wide: number): number {
  // L² - v² = w² + (L - d)(L + d), d the anchor distance. Taking the
  // difference first preserves slack even one representable step above taut.
  const excess: number = Math.sqrt(
    ((length - distance) / length) * (1 + distance / length),
  );
  const ratio: number = (length / wide) * excess;
  // Beyond one reciprocal ulp, sqrt(1 + ratio²) - 1 is bounded by ratio
  // to working precision. Split the root before the ratio can overflow.
  let uSquared: number;
  if (ratio >= 1 / Number.EPSILON)
    uSquared = Math.sqrt(120 * excess) * (Math.sqrt(length) / Math.sqrt(wide));
  else {
    const slack: number = (ratio * ratio) / (Math.sqrt(1 + ratio * ratio) + 1);
    const outward: number = slack * (1 + 4 * Number.EPSILON);
    uSquared = (120 * outward) / (Math.sqrt(100 + 120 * outward) + 10);
  }
  return (2 * Math.sqrt(uSquared) * (1 + 2 * Number.EPSILON)) / wide;
}
