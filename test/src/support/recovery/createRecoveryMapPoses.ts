import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

/** Supply three world-to-camera poses with a unit first baseline. */
export function createRecoveryMapPoses(): IAutoMovieRecoveryMapPose[] {
  return [0, 0.04, -0.08].map(
    (angle: number, at: number): IAutoMovieRecoveryMapPose => ({
      rotation: [
        Math.cos(angle),
        0,
        Math.sin(angle),
        0,
        1,
        0,
        -Math.sin(angle),
        0,
        Math.cos(angle),
      ],
      translation:
        at === 0
          ? [0, 0, 0]
          : at === 1
            ? [
                -1 / Math.hypot(1, 0.1, 0.02),
                0.1 / Math.hypot(1, 0.1, 0.02),
                0.02 / Math.hypot(1, 0.1, 0.02),
              ]
            : [-1.7, -0.08, 0.06],
    }),
  );
}
