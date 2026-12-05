
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareWearablePlacement } from "./prepareWearablePlacement";

/**
 * A wearable's site on a posture, read once and tried at many turns.
 * Parameter body: The body.
 * Parameter prop: The wearable.
 * Parameter region: The region it goes onto.
 * Returns: For the posture whose region receives the wearable, `frame`, the
 * wearable's world frame at a turn about the region's normal, degrees; `point`,
 * a copy of the region's world point, metres.
 * When the wearable declares no `wear` socket.
 */
export function prepareWearableSite(
  body: IAutoMovieMotionHumanBody,
  prop: IAutoMovieMotionHumanProp,
  region: AutoMovieHumanoidRegion,
): (posture: IAutoMovieMotionHumanPosture) => IPrepareSiteResult {
  const { align, place, trunk }: ReturnType<typeof prepareWearablePlacement> =
    prepareWearablePlacement(body, prop, region);
  return (posture: IAutoMovieMotionHumanPosture): IPrepareSiteResult => {
    const at: IAutoMovieMotionHumanTrunk.IRegionResult = trunk(posture);
    const aligned: IAutoMovieQuaternion = align(at, posture.yaw);
    function frame(turn: number): IAutoMovieRigidTransform {
      return place(at, aligned, turn);
    }
    return { frame, point: (): IAutoMovieVector3 => ({ ...at.point }) };
  };
}

/**
 * The record of `IPrepareSiteResult`'s site.
 */
type IPrepareSiteResult = {
  frame: (turn: number) => IAutoMovieRigidTransform;
  point: () => IAutoMovieVector3;
};
