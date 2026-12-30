import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { measureProperty } from "../findings/measureProperty";
import { binaryExponent } from "../fluid-courant/binaryExponent";

/**
 * Equivalent base hinge torsional stiffness for a linearly tapered round
 * Euler-Bernoulli cantilever matching tip deflection under a transverse tip
 * point load.
 *
 * A round cantilever of length `L`, Young's modulus `E`, base radius `r`, and
 * tip radius `t` deflects `F L³ / (3 E I (t / r))` under a tip force `F`,
 * with `I = π r⁴ / 4`. A rigid member on a base torsional spring `k` deflects
 * `F L² / k`. Matching both gives `k = 3 E I (t / r) / L`.
 *
 * @reference Habel, Kusternig, and Wimmer, "Physically guided animation of
 *   trees", Computer Graphics Forum 28(2), 2009, eq. 16: tapered round
 *   cantilever tip stiffness.
 */
// Six factors within 2^±128 keep every direct intermediate normal.
const DIRECT_LIMIT: number = 3.402823669209385e38;
const INV_DIRECT_LIMIT: number = 1 / DIRECT_LIMIT;

export function taperedBeamHingeStiffness(
  beam: AutoMoviePhysicsBeamMechanics.ITaperedBeam,
): IAutoMovieStagingResult<number> {
  const { length, radius, tip, stiffness } = beam;
  if (
    length > 0 && radius > 0 && tip > 0 && stiffness > 0 &&
    length <= DIRECT_LIMIT && radius <= DIRECT_LIMIT && tip <= DIRECT_LIMIT && stiffness <= DIRECT_LIMIT &&
    length >= INV_DIRECT_LIMIT && radius >= INV_DIRECT_LIMIT && tip >= INV_DIRECT_LIMIT && stiffness >= INV_DIRECT_LIMIT
  ) {
    const value: number = (3 * Math.PI / 4) * (stiffness * radius) * (tip * radius) * (radius / length);
    if (value > 0 && value < Infinity) return { success: true, value };
  }
  return measureProperty(
    "AutoMoviePhysicsBeamMechanics.hingeStiffness",
    [
      ["length", length, "m", "positive"],
      ["radius", radius, "m", "positive"],
      ["tip", tip, "m", "positive"],
      ["stiffness", stiffness, "Pa", "positive"],
    ],
    () => {
      const largest: number = Math.max(stiffness, radius, tip, length);
      if (
        largest === Infinity ||
        (largest <= DIRECT_LIMIT && Math.min(stiffness, radius, tip, length) >= INV_DIRECT_LIMIT)
      )
        return (3 * Math.PI / 4) * (stiffness * radius) * (tip * radius) * (radius / length);
      const pow = AutoMovieGeometryMath.pow;
      const r = binaryExponent(radius);
      const e = binaryExponent(stiffness);
      const t = binaryExponent(tip);
      const l = binaryExponent(length);
      const base = radius / pow(2, r);
      const coefficient = (3 * Math.PI / 4) * (stiffness / pow(2, e)) *
        base * base * base * (tip / pow(2, t)) / (length / pow(2, l));
      const exponent = e + 3 * r + t - l;
      const shift = Math.max(-1022, Math.min(1023, exponent));
      return coefficient * pow(2, exponent - shift) * pow(2, shift);
    },
  );
}
