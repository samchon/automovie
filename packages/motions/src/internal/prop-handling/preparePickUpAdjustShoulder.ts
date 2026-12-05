import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareHumanTrunkResolve } from "../../internal/trunk-pose/prepareHumanTrunkResolve";

/**
 * Actual holding shoulder through its same-body fixed-name reader, world
 * metres.
 * Parameter side: The arm.
 * Parameter read: The body's trunk reader that demands the arm's upper arm.
 * Returns: The shoulder at a posture.
 */
export function preparePickUpAdjustShoulder(
  side: AutoMovieHumanSide,
  read: ReturnType<typeof prepareHumanTrunkResolve>,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const index: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    read(posture)[index]!.worldPosition;
}
