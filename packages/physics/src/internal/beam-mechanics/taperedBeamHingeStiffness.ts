import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { measureProperty } from "../findings/measureProperty";
import { cantileverHingeStiffness } from "./cantileverHingeStiffness";

/** Admit the measures of a tapered round cantilever and give the stiffness of its base hinge, N·m/rad. */
export function taperedBeamHingeStiffness(
  beam: AutoMoviePhysicsBeamMechanics.ITaperedBeam,
): IAutoMovieStagingResult<number> {
  const { length, radius, tip, stiffness } = beam;
  const value: number = length > 0 && radius > 0 && tip > 0 && stiffness > 0
    ? cantileverHingeStiffness(beam)
    : 0;
  if (value > 0 && value < Infinity) return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsBeamMechanics.hingeStiffness",
    [
      ["length", length, "m", "positive"],
      ["radius", radius, "m", "positive"],
      ["tip", tip, "m", "positive"],
      ["stiffness", stiffness, "Pa", "positive"],
    ],
    () => value,
    // Only a beam without end has no stiffness left at its hinge.
    length === Infinity ? "nonnegative" : "positive",
  );
}
