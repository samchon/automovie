import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { HumanHand } from "../../../posture/internal/HumanHand";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";

/*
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
    point: HumanHand.prepareFrame(context.body, side, "grip")(bones).point,
    rotation:
      bones[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!.worldRotation,
  };
}

/*
 * The alternatives of `HeldContext`'s site.
 */
type HeldContext = "body" | "entry";
