import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

export function noRigidSite(axis: string, target: IAutoMovieMotionFrameTargetSite): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value: target,
    reason: "the named contact is not a fixed site on the seat's rigid prop",
    fix: "name the seat and both rigid pegs on the same nonarticulating prop",
  });
}
