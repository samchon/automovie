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
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.bendingFromMoments",
    [
      ["bend", bend, "N·m²", "nonnegative"],
      ["moment ratio", ratio, "m⁴/m⁴", "positive"],
    ],
    () => bend * ratio,
    bend === 0 ? "nonnegative" : "positive",
  );
}
