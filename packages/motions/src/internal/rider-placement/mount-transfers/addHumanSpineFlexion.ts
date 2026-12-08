import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** Add signed spine flexion in degrees while preserving the other axes. */
export function addHumanSpineFlexion(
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
