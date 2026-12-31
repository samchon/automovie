import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";

/**
 * Bound the greatest curvature of a hanging inextensible catenary without
 * bending stiffness between two anchor points.
 *
 * A catenary of length `L` across horizontal span `w` and vertical rise `v`
 * satisfies `r = √(L² − v²) / w = sinh(u) / u`, with curvature `2 u / w` at its
 * vertex. Because `1 + u² / 6 + u⁴ / 120 <= sinh(u) / u` for `u >= 0`, the
 * positive root of `u⁴ / 120 + u² / 6 = r − 1` bounds `u` from above:
 * `u² = √(100 + 120 (r − 1)) − 10`. Since `asinh(r u)` increases in `u`, one
 * step of `u = asinh(r u)` tightens that bound and keeps it above the root.
 *
 * The vertex lies outside the cord where `u < m = atanh(v / L)`. The lower
 * anchor then bends most, by `2 u / (w cosh²(m − u))`, which increases in `u`.
 *
 * Returns `0` on a taut cord and `Infinity` where rounding cannot tell the
 * horizontal span from zero, so the cord can hang folded.
 *
 * @reference Meriam and Kraige, Engineering Mechanics: Statics, 8th ed., Wiley,
 *   Ch. 5: inextensible hanging cable catenary equation and vertex curvature.
 */
export function catenaryCurvatureBound(
  props: AutoMoviePhysicsCordMechanics.ICatenaryProps,
): IAutoMovieStagingResult<number> {
  const { from, to, length, gravity } = props;
  const producer: string = "AutoMoviePhysicsCordMechanics.catenaryCurvature";
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const distance: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
  const scale: number = gravity === undefined
    ? 1
    : Math.max(Math.abs(gravity.x), Math.abs(gravity.y), Math.abs(gravity.z));
  let errors: IFinding[] | undefined;
  let warnings: IFinding[] | undefined;
  // Subtracting opposite anchor coordinates can overflow.
  if (distance < Infinity) {
    if (length >= 0 && length < distance)
      (errors ??= []).push(createFinding(
        producer, "conflict", length, `at least ${distance} m between anchors`,
        `An inextensible cord of ${length} m cannot span ${distance} m.`,
        "Lengthen the cord or move the anchors closer together.",
      ));
  } else
    (errors ??= []).push(createFinding(
      producer, "range", null, "a representable anchor distance",
      "The anchor distance exceeds the range of the catenary calculation.",
      "Check both anchor positions and their units.",
    ));
  if (length < 0)
    (errors ??= []).push(createFinding(
      producer, "range", length, "a nonnegative length in m",
      `The cord length is ${length} m.`, "Supply a nonnegative cord length.",
    ));
  if (gravity === undefined)
    (warnings ??= []).push(createFinding(
      producer, "missing", null, "a gravity direction",
      "The catenary assumes the Y axis is vertical.", "Supply the gravity vector.",
    ));
  else if (scale === 0)
    (errors ??= []).push(createFinding(
      producer, "range", scale, "a nonzero gravity vector",
      `A maximum gravity component of ${scale} m/s² gives no vertical direction.`,
      "Supply a gravity vector with a defined direction.",
    ));
  const findings = warnings === undefined ? {} : { warnings };
  if (errors !== undefined)
    return { success: false, value: null, errors, ...findings };
  if (length === distance) return { success: true, value: 0, ...findings };

  const gx = gravity === undefined ? 0 : gravity.x / scale;
  const gy = gravity === undefined ? 1 : gravity.y / scale;
  const gz = gravity === undefined ? 0 : gravity.z / scale;
  const inverse = 1 / AutoMovieGeometryMath.hypot(gx, gy, gz);
  const x = gx * inverse;
  const y = gy * inverse;
  const z = gz * inverse;
  const across: number = AutoMovieGeometryMath.hypot(dy * z - dz * y, dz * x - dx * z, dx * y - dy * x);
  // The unit vertical and the products leave the span within 16 ulps of the distance.
  const error: number = 16 * Number.EPSILON * distance;
  if (across <= error && length < Infinity) return { success: true, value: Infinity, ...findings };
  const value: number = length === Infinity
    ? Infinity
    : curvatureOf(length, distance, across, error, Math.abs(dx * x + dy * y + dz * z));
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

/**
 * @param across Measured horizontal span.
 * @param error Bound on the rounding error of `across`, less than `across`.
 * @param rise Vertical distance between the anchors.
 */
function curvatureOf(
  length: number,
  distance: number,
  across: number,
  error: number,
  rise: number,
): number {
  const wide: number = across - error;
  // L² - v² = w² + (L - d)(L + d), d the anchor distance. Taking the
  // difference first preserves slack even one representable step above taut.
  // Subtraction and `hypot` leave `d` within four ulps.
  const slack: number = length - distance + 4 * Number.EPSILON * distance;
  const excess: number = Math.sqrt((slack / length) * (1 + distance / length));
  const u: number = halfSpanOf(length, wide, excess);
  // atanh(v / L), from below. The slack above keeps it under 18.
  const vertex: number = AutoMovieGeometryMath.log(
    (1 + rise / length) /
      AutoMovieGeometryMath.hypot((across + error) / length, excess),
  );
  const greatest: number = ((2 * u) / wide) * OUTWARD;
  if (u >= vertex) return greatest;
  const decay: number = AutoMovieGeometryMath.exp(u - vertex);
  const sech: number = (2 * decay) / (1 + decay * decay);
  return greatest * sech * sech;
}

/** Bound the root of `sinh(u) = u √(1 + (L e / w)²)` from above. */
function halfSpanOf(length: number, wide: number, excess: number): number {
  const ratio: number = (length / wide) * excess;
  // Here √(1 + ratio²) rounds to the ratio, which can overflow. Its logarithm
  // cannot. Twice that logarithm bounds the root before the asinh step.
  if (ratio >= 1 / Number.EPSILON) {
    const log: number = AutoMovieGeometryMath.log(length) -
      AutoMovieGeometryMath.log(wide) + AutoMovieGeometryMath.log(excess);
    return log + AutoMovieGeometryMath.log(4 * log);
  }
  const root: number = Math.sqrt(1 + ratio * ratio);
  const s: number = (ratio * ratio) / (root + 1);
  const quartic: number = Math.sqrt((120 * s) / (Math.sqrt(100 + 120 * s) + 10));
  // Below one, the omitted terms of the series change the root by under 1/1680.
  if (quartic <= 1) return quartic;
  const sinh: number = root * quartic;
  return Math.min(
    quartic,
    AutoMovieGeometryMath.log(sinh + Math.sqrt(1 + sinh * sinh)),
  );
}

/**
 * Covers the rounding of the root, the span and the decay, in units of
 * `Number.EPSILON`. The logarithms of the largest ratio leave under 64 relative
 * to a root above 36. The decay leaves twice the absolute error of an exponent
 * under 18, which stays under 128. The two never occur together.
 */
const OUTWARD: number = 1 + 256 * Number.EPSILON;
