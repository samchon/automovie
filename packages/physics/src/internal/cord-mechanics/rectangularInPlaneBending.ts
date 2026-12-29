import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

/**
 * Compute the in-plane flexural rigidity `bend * (width / thickness)²` of a
 * homogeneous rectangular cross-section from its out-of-plane flexural
 * rigidity `bend` about the flat face.
 *
 * For a uniform rectangle of width `w` and thickness `t`, the second moment of
 * area scales as `I_in / I_out = (t w³ / 12) / (w t³ / 12) = (w / t)²`.
 *
 * @reference Beer, Johnston, DeWolf and Mazurek, Mechanics of Materials, 7th
 *   ed., McGraw-Hill: second moments of area of a rectangular cross-section.
 */
export function rectangularInPlaneBending(
  props: AutoMoviePhysicsCordMechanics.IInPlaneBendingProps,
): IAutoMovieStagingResult<number> {
  const { bend, width, thickness } = props;
  const valid = bend >= 0 && width > 0 && thickness > 0;
  const value = valid ? calculate(bend, width, thickness) : 0;
  // A valid measurement may overflow or lose a positive result to underflow.
  if (valid && (value > 0 || (value === 0 && (bend === 0))) && value < Infinity)
    return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity",
    [
      ["bend", bend, "N·m²", "nonnegative"],
      ["width", width, "m", "positive"],
      ["thickness", thickness, "m", "positive"],
    ],
    () => value,
    bend === 0 ? "nonnegative" : "positive",
  );
}

function calculate(bend: number, width: number, thickness: number): number {
  if (bend === 0) return 0;
  const ratio: number = width / thickness;
  // A small rigidity can offset even a ratio outside binary64 range.
  if (ratio === Infinity) {
    const root: number = (Math.sqrt(bend) * width) / thickness;
    return root * root;
  }
  return bend * ratio * ratio;
}
