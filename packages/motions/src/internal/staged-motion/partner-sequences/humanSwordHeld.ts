import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareFrame as humanHandPrepareFrame } from "../../hand-placement/human-hand/prepareFrame";

/**
 * The blade hand's grip frame as the entry pose holds it, world: where a
 * stroke leaves from and returns to.
 */
export function humanSwordHeld(
  context: Pick<IAutoMovieMotionHumanActionContext, HeldContext>,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    context.entry.pose,
  );
  return {
    point: humanHandPrepareFrame(context.body, side, "grip")(bones).point,
    rotation:
      bones[
        side === "left"
          ? AutoMovieCoreBoneIndex.leftHand
          : AutoMovieCoreBoneIndex.rightHand
      ]!.worldRotation,
  };
}

/**
 * The alternatives of `HeldContext`'s site.
 */
type HeldContext = "body" | "entry";
