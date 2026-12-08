import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { readHumanReachEndBone as endBone } from "./readHumanReachEndBone";

/**
 * The hand bone's world frame on the entry pose.
 */
export function readHumanReachEntryHand(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieRigidTransform {
  const name: AutoMovieHumanoidBone = endBone(true, side === "left");
  const bone: IAutoMovieResolvedBone = preparePoseBones(context.body, [name])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[name]]!;
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}
