import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";


export function noRigidSite(axis: string, target: IAutoMovieMotionFrameTargetSite): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis,
    value: target,
    reason: "the named contact is not a fixed site on the seat's rigid prop",
    fix: "name the seat and both rigid pegs on the same nonarticulating prop",
  });
}
