import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

/**
 * The support law's part for a hold's effector.
 *
 * @param effector The hold's effector.
 * @returns The part.
 */
export function hangHoldPart(
  effector: IAutoMovieMotionHumanBase.IHoldEffector,
): IAutoMovieMotionHumanSupport.Part {
  if (effector.type === "pelvis") return "seat";
  const left: boolean = effector.side === "left";
  return effector.type === "hand"
    ? left
      ? "leftHand"
      : "rightHand"
    : effector.type === "foot"
      ? left
        ? "leftFoot"
        : "rightFoot"
      : left
        ? "leftKnee"
        : "rightKnee";
}
