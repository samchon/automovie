import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * The part of the body a hand or foot bone bears by; none for another bone.
 */
export function partOf(
  bone: AutoMovieHumanoidBone,
): IAutoMovieMotionHumanContactWindow["part"] | undefined {
  const foot: boolean = bone.endsWith("Foot") || bone.endsWith("Toes");
  const hand: boolean = /Hand$|Thumb|Index|Middle|Ring|Little/.test(bone);
  if (!foot && !hand) return undefined;
  return bone.startsWith("left")
    ? foot
      ? "leftFoot"
      : "leftHand"
    : foot
      ? "rightFoot"
      : "rightHand";
}
