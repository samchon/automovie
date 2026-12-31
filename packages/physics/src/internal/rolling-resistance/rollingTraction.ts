import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsRollingResistance } from "../../services/AutoMoviePhysicsRollingResistance";
import { createFinding } from "../findings/createFinding";

/**
 * Eliminate acceleration from m a = F + T and I a / r = M - T r.
 * Dividing inertia by the radius twice avoids forming a squared length.
 */
export function rollingTraction(
  { mass, inertia, radius, force, moment }: AutoMoviePhysicsRollingResistance.ITractionProps,
): IAutoMovieStagingResult<number> {
  if (mass > 0 && radius > 0 && inertia > 0) {
    const rotating = inertia / radius / radius;
    const total = mass + rotating;
    if (rotating > 0 && total < Infinity) {
      const reaction = (mass / total) * (moment / radius) - (rotating / total) * force;
      // Torque divided by a very small radius can overflow the reaction.
      if (Math.abs(reaction) < Infinity) return { success: true, value: reaction };
    }
  }
  return {
    success: false, value: null,
    errors: [createFinding(
      "AutoMoviePhysicsRollingResistance.traction", "range", [mass, inertia, radius, force, moment],
      "Positive mass, inertia and radius with finite forces and moments",
      "The given measurements do not determine a representable rolling reaction.",
      "Check the mass, inertia, radius and external loads in SI units.",
    )],
  };
}
