import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../body-kinematics/readHumanBone";
import { HUMAN_TOUCH_ARM_REFERENCE_MARGIN } from "./HUMAN_TOUCH_ARM_REFERENCE_MARGIN";

/**
 * Keep the fitted forearm twist inside its anatomical range. All other angles
 * come directly from the selected arm's actual fit, in degrees.
 * Parameter body: Body supplying the chosen side's lower-arm twist constraint.
 * Parameter side: The fitted arm's side.
 * Returns: The reader, from the upper and lower arm joint angles of the actual
 * unreferred fit, of the original angles for a missing or narrow range, or a
 * reference with only its forearm twist bounded.
 */
export function prepareHumanTouchArmReferenceBoundedReference(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (solved: IAutoMovieHumanLimbReference) => IAutoMovieHumanLimbReference {
  const bone: "leftLowerArm" | "rightLowerArm" =
    side === "left" ? "leftLowerArm" : "rightLowerArm";
  // A law does not ask a joint at the end of its range: the forearm's
  // twist is kept `MARGIN` degrees inside the forearm's own range.
  const range: IAutoMovieAngleRange | null =
    AutoMovieCoreKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    )?.twist ?? null;
  if (
    range === null ||
    range.max - range.min <= 2 * HUMAN_TOUCH_ARM_REFERENCE_MARGIN
  )
    return (
      solved: IAutoMovieHumanLimbReference,
    ): IAutoMovieHumanLimbReference =>
      solved;
  const least: number = range.min + HUMAN_TOUCH_ARM_REFERENCE_MARGIN;
  const most: number = range.max - HUMAN_TOUCH_ARM_REFERENCE_MARGIN;
  return (
    solved: IAutoMovieHumanLimbReference,
  ): IAutoMovieHumanLimbReference => ({
    ...solved,
    lower: [
      solved.lower[0],
      solved.lower[1],
      Math.min(most, Math.max(least, solved.lower[2])),
    ],
  });
}
