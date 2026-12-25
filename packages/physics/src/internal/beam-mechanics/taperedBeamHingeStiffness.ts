import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { circularSecondMoment } from "./circularSecondMoment";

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
 * Returns `0` when any geometric or elastic input is non-positive or
 * non-finite.
 *
 * @reference Habel, Kusternig, and Wimmer, "Physically guided animation of
 *   trees", Computer Graphics Forum 28(2), 2009, eq. 16: tapered round
 *   cantilever tip stiffness.
 */
export function taperedBeamHingeStiffness(
  beam: AutoMoviePhysicsBeamMechanics.ITaperedBeam,
): number {
  const { length, radius, tip, stiffness } = beam;
  if (
    !(length > 0) ||
    !Number.isFinite(length) ||
    !(radius > 0) ||
    !Number.isFinite(radius) ||
    !(tip > 0) ||
    !Number.isFinite(tip) ||
    !(stiffness > 0) ||
    !Number.isFinite(stiffness)
  )
    return 0;
  const second: number = circularSecondMoment(radius);
  return (3 * stiffness * second * (tip / radius)) / length;
}
