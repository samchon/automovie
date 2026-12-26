import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { measureProperty } from "../findings/measureProperty";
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
 * @reference Habel, Kusternig, and Wimmer, "Physically guided animation of
 *   trees", Computer Graphics Forum 28(2), 2009, eq. 16: tapered round
 *   cantilever tip stiffness.
 */
export function taperedBeamHingeStiffness(
  beam: AutoMoviePhysicsBeamMechanics.ITaperedBeam,
): IAutoMovieStagingResult<number> {
  const { length, radius, tip, stiffness } = beam;
  return measureProperty(
    "AutoMoviePhysicsBeamMechanics.hingeStiffness",
    [
      ["length", length, "m", "positive"],
      ["radius", radius, "m", "positive"],
      ["tip", tip, "m", "positive"],
      ["stiffness", stiffness, "Pa", "positive"],
    ],
    () => (3 * stiffness * circularSecondMoment(radius) * (tip / radius)) / length,
  );
}
