import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanMountedPathsWithout } from "./HumanMountedPaths";
import type { IHumanMountedSeatsContext } from "./IHumanMountedSeatsContext";
import { HUMAN_MOUNTED_SEATS_ABDUCTION } from "./HUMAN_MOUNTED_SEATS_ABDUCTION";

/**
 * The vaulter's basic seat: the entered seat astride, its arms stretched to
 * the sides with the fingertips at eye level.
 * Parameter context: The seat's context.
 * Returns: The posture.
 */
export function humanMountedSeatsBasic(context: IHumanMountedSeatsContext): IAutoMovieMotionHumanPosture {
  const m: IAutoMovieMotionHumanBody["measure"] = context.body.measure;
  const arm: number = m.upperArm + m.forearm + m.hand;
  const rise: number =
    (Math.asin(
      Math.max(-1, Math.min(1, (m.eyeHeight - m.shoulderHeight) / arm)),
    ) *
      180) /
    Math.PI;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] =
    prepareHumanMountedPathsWithout(["leftArm", "rightArm"])(
      context.entry.limbs,
    );
  return {
    ...context.entry,
    limbs,
    joints: {
      ...context.entry.joints,
      leftUpperArm: [0, HUMAN_MOUNTED_SEATS_ABDUCTION + rise, 0],
      rightUpperArm: [0, HUMAN_MOUNTED_SEATS_ABDUCTION + rise, 0],
      leftLowerArm: [0, 0, 0],
      rightLowerArm: [0, 0, 0],
    },
  };
}
