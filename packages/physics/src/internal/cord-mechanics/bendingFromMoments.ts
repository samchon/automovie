import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

/**
 * Euler-Bernoulli flexural rigidity EI of a homogeneous section. The modulus
 * cancels when transferring the measured rigidity between principal axes.
 *
 * @reference Beer, Johnston, DeWolf and Mazurek, Mechanics of Materials, 7th
 *   ed., McGraw-Hill, flexure of beams about a principal axis.
 */
export function bendingFromMoments(
  props: AutoMoviePhysicsCordMechanics.IMomentBendingProps,
): IAutoMovieStagingResult<number> {
  const { bend, ratio } = props;
  const valid = bend >= 0 && ratio > 0;
  const value = valid ? bend * ratio : 0;
  // A valid measurement may overflow or lose a positive result to underflow.
  if (valid && (value > 0 || (value === 0 && (bend === 0))) && value < Infinity)
    return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.bendingFromMoments",
    [
      ["bend", bend, "N·m²", "nonnegative"],
      ["moment ratio", ratio, "m⁴/m⁴", "positive"],
    ],
    () => value,
    bend === 0 ? "nonnegative" : "positive",
  );
}
