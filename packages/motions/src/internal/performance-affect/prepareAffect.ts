import type {
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { display } from "./prepare-affect/display";

/**
 * Affect displays as an additive layer, each a few pulses of trunk, shoulder,
 * head and jaw angles that start and end at zero. A pulse is keyed where it
 * turns, at rest there, so every segment is a minimum-jerk quintic, and the
 * pulses of a display add.
 *
 * They are joint angles because no body point is brought anywhere: the display
 * is the trunk's and head's own convulsion or stretch. Limb goals are untouched
 * and solved after the trunk, so contacts and held objects stay where they are.
 *
 * Amplitudes and timings are provisional, read from no measured source, except
 * where a display cites one.
 */
export function prepareAffect(
  displays: readonly IAutoMovieMotionHumanAffect.IDisplay[],
): IAutoMovieMotionHumanLayer {
  const tracks: readonly IAutoMovieMotionHumanPreparedJoint[] =
    displays.flatMap(display);
  return {
    name: "affect",
    channels: ["head", "trunk"],
    prepare: (): IAutoMovieMotionHumanPreparedPart =>
      prepareHumanPart({ tracks }),
  };
}
