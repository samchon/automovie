import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Locate a loss of numeric range in the action that owns the key sequence. */
export function refuseHumanPolynomial(
  count: number,
  context?: Pick<IAutoMovieMotionHumanActionContext, "subject" | "offset">,
): ReturnType<typeof refuseHumanMotion> {
  return refuseHumanMotion({
    kind: "parameter",
    performer: context?.subject,
    axis: "keys",
    value: count,
    reason: "the key intervals or values exceed the numeric range of the prepared polynomial",
    fix: "rescale the key intervals or values to keep the polynomial representable",
  }, context?.offset);
}
