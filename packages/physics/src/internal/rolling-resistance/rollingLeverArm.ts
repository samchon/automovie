import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsRollingResistance } from "../../services/AutoMoviePhysicsRollingResistance";
import { measureProperty } from "../findings/measureProperty";

/**
 * Compute the rolling-resistance contact-patch lever arm `a = C_rr * R` (m)
 * from a dimensionless rolling resistance coefficient `C_rr` (retarding force
 * over normal load) and the rolling body's radius `R` (m).
 *
 * @reference Beer, Johnston, Mazurek, Cornwell and Self, Vector Mechanics for
 *   Engineers: Statics, 11th ed., McGraw-Hill, Ch. 8: rolling-resistance
 *   offset (lever arm `a = C_rr R`).
 */
export function rollingLeverArm(
  props: AutoMoviePhysicsRollingResistance.ILeverArmProps,
): IAutoMovieStagingResult<number> {
  const { coefficient, radius } = props;
  return measureProperty(
    "AutoMoviePhysicsRollingResistance.leverArm",
    [
      ["coefficient", coefficient, "ratio", "nonnegative"],
      ["radius", radius, "m", "positive"],
    ],
    () => coefficient * radius,
    coefficient === 0 ? "nonnegative" : "positive",
  );
}
