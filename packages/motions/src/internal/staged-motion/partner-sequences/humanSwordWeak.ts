import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_SWORD_THIRDS } from "./HUMAN_SWORD_THIRDS";

/**
 * Where a held blade's weak lies, `THIRDS[0]` of its length back from its
 * point, for a hand frame.
 */
export function humanSwordWeak(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    frame.point,
    AutoMovieCoreQuaternion.rotateVector(
      frame.rotation,
      AutoMovieCoreVector3.subtract(
        tool.tip,
        AutoMovieCoreVector3.scale(
          tool.axis,
          HUMAN_SWORD_THIRDS[0] * tool.length,
        ),
      ),
    ),
  );
}
