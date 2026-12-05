import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The shoulder's flexion and abduction as Alt Murphy et al. 2006 measure them
 * for the drinking task, in whose definition `FLEXION` and `ABDUCTION` are
 * bounds: "for shoulder flexion/extension in sagittal plane and
 * abduction/adduction in frontal plane", the angle "between the vectors joining
 * the shoulder and elbow markers and the vertical vector from the shoulder
 * marker toward the hip". Each is the unsigned angle between the
 * shoulder-to-elbow vector and the shoulder-to-hip vector, both projected on
 * one plane through the body's heading: the sagittal one (forward and up) for
 * the flexion, the frontal one (to the side and up) for the abduction. What
 * still differs from the source: the planes are the body's heading's, where the
 * source's are the laboratory's; the points are the joints' centres, where the
 * source's are skin markers; and the source's own caution holds, that these
 * "are not the true joint angles".
 * Parameter side: The arm.
 * Returns: The flexion and the abduction, degrees, unsigned, of a posed body's
 * bones and its heading, degrees.
 */
export function prepareDrinkingShoulder(
  side: AutoMovieHumanSide,
): (
  bones: readonly (Pick<IAutoMovieResolvedBone, "worldPosition"> | undefined)[],
  yaw: number,
) => IAutoMovieMotionHumanDrinkingArm.IMeasuredResult {
  const left: boolean = side === "left";
  const upperArm: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
  const lowerArm: number = left
    ? AutoMovieEngineBoneIndex.leftLowerArm
    : AutoMovieEngineBoneIndex.rightLowerArm;
  const upperLeg: number = left
    ? AutoMovieEngineBoneIndex.leftUpperLeg
    : AutoMovieEngineBoneIndex.rightUpperLeg;
  return (
    bones: readonly (
      | Pick<IAutoMovieResolvedBone, "worldPosition">
      | undefined
    )[],
    yaw: number,
  ): IAutoMovieMotionHumanDrinkingArm.IMeasuredResult => {
    const shoulder: IAutoMovieVector3 = bones[upperArm]!.worldPosition;
    const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones[lowerArm]!.worldPosition,
      shoulder,
    );
    const hip: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones[upperLeg]!.worldPosition,
      shoulder,
    );
    const heading: number = (yaw * Math.PI) / 180;
    return {
      flexion: between(arm, hip, {
        x: Math.sin(heading),
        y: 0,
        z: Math.cos(heading),
      }),
      abduction: between(arm, hip, {
        x: Math.cos(heading),
        y: 0,
        z: -Math.sin(heading),
      }),
    };
  };
}

/**
 * The unsigned angle between the two vectors projected on the plane through
 * the world's up and `along`.
 */
function between(
  arm: IAutoMovieVector3,
  hip: IAutoMovieVector3,
  along: IAutoMovieVector3,
): number {
  const a: [number, number] = [
    AutoMovieEngineVector3.dot(arm, along),
    AutoMovieEngineVector3.dot(arm, UP),
  ];
  const b: [number, number] = [
    AutoMovieEngineVector3.dot(hip, along),
    AutoMovieEngineVector3.dot(hip, UP),
  ];
  const lengths: number = Math.hypot(...a) * Math.hypot(...b);
  return lengths > 0
    ? (Math.acos(
        Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / lengths)),
      ) *
        180) /
        Math.PI
    : 0;
}

/**
 * The world's up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
