import type {
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionManner,
  IAutoMovieRandom,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { modifiers as humanEffortModifiers } from "../human-effort/human-effort/modifiers";
import type { IMotionMannerVariationAxes } from "./IMotionMannerVariationAxes";
import { MOTION_MANNER_BOUNDS } from "./MOTION_MANNER_BOUNDS";
import { MOTION_MANNER_HOLD } from "./MOTION_MANNER_HOLD";
import { readMotionMannerOffset } from "./readMotionMannerOffset";

/**
 * The modifiers of a manner.
 *
 * The tempo divides the effort's tempo by the pace; the hold lengthens it
 * further with bound Flow; the extent is the effort's scaled by the
 * intensity. With variation, the tempo and the extent each take a seeded
 * factor whose bound the consistency sets, or else the performer's timing
 * and path skill.
 *
 * @param manner The manner.
 * @param random The stream the variation is drawn from; indices 0 and 1 are
 *   read.
 * @param axes The performer's temporal and spatial skills, used when the
 *   manner leaves consistency unspecified.
 * @returns The modifiers.
 * @throws {AutoMovieMotionHumanRefusal} `parameter` when the intensity is
 *   outside (0, 1], the pace is not positive, or the consistency or the
 *   variation is outside [0, 1].
 */
export function resolveMotionManner(
  manner: IAutoMovieMotionManner,
  random: IAutoMovieRandom,
  axes: IMotionMannerVariationAxes,
): IAutoMovieMotionManner.IModifiers {
  const intensity: number = manner.intensity ?? 1;
  const pace: number = manner.pace ?? 1;
  const consistency: number | undefined = manner.consistency;
  const variation: number = manner.variation ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within(
    "manner.intensity",
    intensity,
    0,
    1,
    "",
    "minimum",
  );
  AutoMovieMotionHumanRefusal.Bound.above("manner.pace", pace, 0);
  if (consistency !== undefined)
    AutoMovieMotionHumanRefusal.Bound.within("manner.consistency", consistency, 0, 1);
  AutoMovieMotionHumanRefusal.Bound.within("manner.variation", variation, 0, 1);
  const effort: IAutoMovieMotionHumanEffort.IModifiers =
    humanEffortModifiers(manner.effort);
  const tempo: number =
    (effort.tempo / pace) *
    readMotionMannerOffset(
      variation,
      MOTION_MANNER_BOUNDS.tempo,
      consistency ?? axes.timing,
      random,
      0,
    );
  return {
    tempo,
    hold: tempo * (1 + MOTION_MANNER_HOLD * (manner.effort?.flow ?? 0)),
    extent:
      effort.extent *
      intensity *
      readMotionMannerOffset(
        variation,
        MOTION_MANNER_BOUNDS.extent,
        consistency ?? axes.path,
        random,
        1,
      ),
    curvature: effort.curvature,
    bend: effort.elbow,
    step: effort.step,
    swing: effort.swing,
  };
}
