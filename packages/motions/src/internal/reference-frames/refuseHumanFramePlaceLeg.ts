import type { IAutoMovieMotionFrameTargetPlace } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** A leg can use only the hanging place. */
export function refuseHumanFramePlaceLeg(
  target: IAutoMovieMotionFrameTargetPlace,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "target.limb",
    value: "leg",
    reason: `only a hang place accepts a leg, but the place is ${target.name}`,
    fix: "omit the limb, or use a hang for the leg",
  });
}
