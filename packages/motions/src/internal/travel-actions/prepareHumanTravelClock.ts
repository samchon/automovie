import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import type { HumanTravelClock } from "./HumanTravelClock";

/** Admit the standing entry and form the fixed rest-to-rest clock. */
export function prepareHumanTravelClock(
  context: IAutoMovieMotionHumanActionContext,
  window: AutoMovieMotionHumanLocomotion.IWindow,
): HumanTravelClock {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  AutoMovieMotionHumanRefusal.Bound.above("seconds", window.seconds, 0, "s");
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: window.wait ?? 0, fixed: true, event: false },
      { name: "move", length: window.seconds, fixed: true },
      { name: "hold", length: window.hold ?? 0, fixed: true },
    ],
  });
}
