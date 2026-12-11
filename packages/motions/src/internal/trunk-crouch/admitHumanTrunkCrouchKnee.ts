import type {
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanTrunkKnee,
} from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/**
 * Refuse a knee depth's own domain: a knee flexion that is not positive, and
 * the travel back or the planted legs that only a depth in metres reads.
 */
export function admitHumanTrunkCrouchKnee(
  props: IAutoMovieMotionHumanTrunk.ICrouch<string>,
  knee: IAutoMovieMotionHumanTrunkKnee,
): void {
  if (knee.degrees <= 0)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "depth.degrees",
      value: knee.degrees,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "degrees",
        open: "minimum",
      },
      reason: `a knee flexion of ${knee.degrees} degrees is not positive`,
      fix: "give the knee's flexion at the lowest pose in positive degrees",
    });
  if (props.back !== undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "back",
      value: props.back,
      reason:
        "a knee depth places the hips over the ankles by the legs' own geometry",
      fix: "omit back, or give the depth in metres",
    });
  if (props.legs !== undefined && props.legs.length !== 2)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "legs",
      value: props.legs,
      reason: "a knee depth bends both legs together",
      fix: "omit legs, or give the depth in metres",
    });
}
