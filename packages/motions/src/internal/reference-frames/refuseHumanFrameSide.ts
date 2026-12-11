import type { IAutoMovieMotionFrameTargetPlace } from "@automovie/interface";

import { refuseHumanFramePlaceLeg } from "./refuseHumanFramePlaceLeg";
import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** A sided body place needs a side. Only a hang accepts a leg. */
export function refuseHumanFrameSide(
  target: IAutoMovieMotionFrameTargetPlace,
): HumanMotionAbort | undefined {
  if (target.side === undefined)
    return createHumanMotionAbort({
      kind: "parameter",
      axis: "target.side",
      value: target.name,
      reason: `a ${target.name} place is taken by one limb`,
      fix: "name the side of the hand or foot it is taken for",
    });
  if (target.limb === "leg" && target.name !== "hang")
    return refuseHumanFramePlaceLeg(target);
  return undefined;
}
