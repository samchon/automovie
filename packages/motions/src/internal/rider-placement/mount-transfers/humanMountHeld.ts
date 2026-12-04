import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFootHeading } from "../../../posture/internal/humanFootHeading";
import { prepareHumanFramePoint } from "../../../posture/internal/prepareHumanFramePoint";
import type { IHumanMountFoot } from "./IHumanMountFoot";

/*
 * Where an entry foot is, as a placement to hold or to leave from: its
 * displayed ankle and heading, and the knee's aim the entry posture gave it,
 * or straight ahead of the ankle when that posture set none in the world.
 * Parameter entry: The entry state.
 * Parameter side: The foot.
 * Returns: The placement.
 */
export function humanMountHeld(
  entry: IAutoMovieMotionHumanEntryState,
  side: AutoMovieHumanSide,
): IHumanMountFoot {
  const limb: IAutoMovieHumanLimbGoal | undefined =
    side === "left"
      ? entry.posture.limbs.leftLeg
      : entry.posture.limbs.rightLeg;
  const ankle: IAutoMovieVector3 = entry.feet[side].ankle;
  return {
    ankle,
    bend:
      limb !== undefined && limb.on === undefined
        ? limb.bend
        : prepareHumanFramePoint({ origin: ankle, yaw: entry.posture.yaw })({
            x: 0,
            y: 0,
            z: 1,
          }),
    yaw: humanFootHeading(entry.feet[side].rotation),
  };
}
