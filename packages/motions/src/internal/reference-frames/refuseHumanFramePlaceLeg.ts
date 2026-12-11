import type { IAutoMovieMotionFrameTargetPlace } from "@automovie/interface";
import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/** A leg can use only the hanging place. */
export function refuseHumanFramePlaceLeg(
  target: IAutoMovieMotionFrameTargetPlace,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis: "target.limb",
    value: "leg",
    reason: `only a hang place accepts a leg, but the place is ${target.name}`,
    fix: "omit the limb, or use a hang for the leg",
  });
}
