import type {
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareHumanTrunkPosePivot } from "../../compose/internal/prepareHumanTrunkPosePivot";
import { prepareHumanTrunkPoseSettle } from "./prepareHumanTrunkPoseSettle";

/*
 * The body swayed over its feet: tilted about the hips, the hips carried over
 * the floor, and the root lowered until both planted legs reach their feet.
 * This is the lean of a body that keeps its feet where they are (a recoil, a
 * push taken, a weight shift).
 * Parameter props: The window, the tilt, the travel and the legs.
 * Returns: The primitive, on the root and the trunk.
 */
export function humanTrunkPoseSway(
  props: IAutoMovieMotionHumanLean.ISway,
): IAutoMovieMotionHumanPrimitive {
  const settle: ReturnType<typeof prepareHumanTrunkPoseSettle> =
    prepareHumanTrunkPoseSettle(props.body);
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
    prepareHumanTrunkPosePivot(props.body);
  return {
    channels: ["root", "trunk"],
    reads: ["root", "trunk", "leftLeg", "rightLeg"],
    start: props.start,
    end: props.end,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture =>
      settle(
        pivot(posture, props.angles(t)),
        props.shift?.(t),
        props.legs?.(t),
      ),
  };
}
