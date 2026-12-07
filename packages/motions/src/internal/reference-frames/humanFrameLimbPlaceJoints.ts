import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** Joint settings for a neutral carrying or hanging limb. */
export function humanFrameLimbPlaceJoints(
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  abduction: number,
  flexion: number,
): IAutoMovieMotionHumanPosture["joints"] {
  const left: boolean = side === "left";
  const upper: readonly [number, number, number] =
    limb === "arm" ? [0, abduction, 0] : [0, 0, 0];
  const lower: readonly [number, number, number] = [flexion, 0, 0];
  const end: readonly [number, number, number] = [0, 0, 0];
  return limb === "arm"
    ? left
      ? { leftUpperArm: upper, leftLowerArm: lower, leftHand: end }
      : { rightUpperArm: upper, rightLowerArm: lower, rightHand: end }
    : left
      ? { leftUpperLeg: upper, leftLowerLeg: lower, leftFoot: end }
      : { rightUpperLeg: upper, rightLowerLeg: lower, rightFoot: end };
}
