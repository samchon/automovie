import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { binaryExponent } from "../fluid-courant/binaryExponent";

/**
 * Stiffness `k = 3 E I (t / r) / L` of the base hinge that gives a rigid bar
 * the tip deflection of a linearly tapered round Euler-Bernoulli cantilever,
 * N·m/rad.
 *
 * A round cantilever of length `L`, Young's modulus `E`, base radius `r`, and
 * tip radius `t` deflects `F L³ / (3 E I (t / r))` under a tip force `F`,
 * with `I = π r⁴ / 4`. A rigid member on a base torsional spring `k` deflects
 * `F L² / k`. Matching both gives `k`, and `k / L²` is the stiffness at the tip.
 *
 * Returns `Infinity` or 0 where the stiffness lies outside the binary64 range.
 *
 * @param beam Four measures above 0.
 * @reference Habel, Kusternig, and Wimmer, "Physically guided animation of
 *   trees", Computer Graphics Forum 28(2), 2009, eq. 16: tapered round
 *   cantilever tip stiffness.
 */
export function cantileverHingeStiffness(
  { length, radius, tip, stiffness }: AutoMoviePhysicsBeamMechanics.ITaperedBeam,
): number {
  const largest: number = Math.max(stiffness, radius, tip, length);
  if (
    largest === Infinity ||
    (largest <= DIRECT_LIMIT && Math.min(stiffness, radius, tip, length) >= INV_DIRECT_LIMIT)
  )
    return (3 * Math.PI / 4) * (stiffness * radius) * (tip * radius) * (radius / length);
  const pow = AutoMovieGeometryMath.pow;
  const r: number = binaryExponent(radius);
  const e: number = binaryExponent(stiffness);
  const t: number = binaryExponent(tip);
  const l: number = binaryExponent(length);
  const base: number = radius / pow(2, r);
  const coefficient: number = (3 * Math.PI / 4) * (stiffness / pow(2, e)) *
    base * base * base * (tip / pow(2, t)) / (length / pow(2, l));
  const exponent: number = e + 3 * r + t - l;
  const shift: number = Math.max(-1022, Math.min(1023, exponent));
  return coefficient * pow(2, exponent - shift) * pow(2, shift);
}

// Six factors within 2^±128 keep every direct intermediate normal.
const DIRECT_LIMIT: number = 3.402823669209385e38;
const INV_DIRECT_LIMIT: number = 1 / DIRECT_LIMIT;
