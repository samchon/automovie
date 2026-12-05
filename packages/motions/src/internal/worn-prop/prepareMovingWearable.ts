
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareWearablePlacement } from "./prepareWearablePlacement";

/**
 * A wearable's frame on a posture that changes from call to call, such as the
 * stroke that carries it onto the head.
 * Parameter body: The body.
 * Parameter prop: The wearable.
 * Parameter region: The region it goes onto.
 * Returns: For a posture, a turn in degrees and an optional pose workspace,
 * the wearable's world frame.
 * When the wearable declares no `wear` socket.
 */
export function prepareMovingWearable(
  body: IAutoMovieMotionHumanBody,
  prop: IAutoMovieMotionHumanProp,
  region: AutoMovieHumanoidRegion,
): (
  posture: IAutoMovieMotionHumanPosture,
  turn: number,
) => IAutoMovieRigidTransform {
  const { align, place, trunk }: ReturnType<typeof prepareWearablePlacement> =
    prepareWearablePlacement(body, prop, region);
  return (
    posture: IAutoMovieMotionHumanPosture,
    turn: number,
  ): IAutoMovieRigidTransform => {
    const at: IAutoMovieMotionHumanTrunk.IRegionResult = trunk(posture);
    return place(at, align(at, posture.yaw), turn);
  };
}
