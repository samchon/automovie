import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * A posture with its spine flexed further forward.
 * Parameter posture: The posture.
 * Parameter degrees: The flexion added, degrees.
 * Returns: The posture leant.
 */
export function humanMountRiderLeant(
  posture: IAutoMovieMotionHumanPosture,
  degrees: number,
): IAutoMovieMotionHumanPosture {
  const spine: readonly [number, number, number] = posture.joints.spine ?? [
    0, 0, 0,
  ];
  return {
    ...posture,
    joints: {
      ...posture.joints,
      spine: [spine[0] + degrees, spine[1], spine[2]],
    },
  };
}
