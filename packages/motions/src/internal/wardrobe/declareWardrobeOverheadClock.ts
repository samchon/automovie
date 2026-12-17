import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import type { WardrobeOverheadPhase } from "./WardrobeOverheadPhase";

/** State the authored lift, descent, hold and recovery. */
export function declareWardrobeOverheadClock({
  lift,
  lower,
  seat,
  recover,
}: Pick<
  AutoMovieMotionHumanWardrobe.IHelmet,
  "lift" | "lower" | "seat" | "recover"
>): IAutoMovieMotionHumanPhases.ISequence<WardrobeOverheadPhase, "relax"> {
  return {
    phases: [
      { name: "lift", length: lift, fixed: true, event: false },
      { name: "lifted", length: lower, fixed: true, event: false },
      { name: "placed", length: seat, fixed: true, event: false },
      { name: "release", length: recover, fixed: true, event: false },
    ],
    names: { end: "relax" },
  };
}
