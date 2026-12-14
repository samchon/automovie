import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

/**
 * The index of the bone a hold's effector bears through for its friction cone:
 * the toes' joint of a foot, the shin of a knee, the hand; none for the pelvis.
 *
 * @param effector The hold's effector.
 * @returns The bone's index, or undefined for the pelvis.
 */
export function hangFrictionBone(
  effector: IAutoMovieMotionHumanBase.IHoldEffector,
): number | undefined {
  if (effector.type === "pelvis") return undefined;
  const left: boolean = effector.side === "left";
  return effector.type === "foot"
    ? left
      ? AutoMovieCoreBoneIndex.leftToes
      : AutoMovieCoreBoneIndex.rightToes
    : effector.type === "knee"
      ? left
        ? AutoMovieCoreBoneIndex.leftLowerLeg
        : AutoMovieCoreBoneIndex.rightLowerLeg
      : left
        ? AutoMovieCoreBoneIndex.leftHand
        : AutoMovieCoreBoneIndex.rightHand;
}
