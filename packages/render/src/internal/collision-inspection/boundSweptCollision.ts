import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { ICollisionMotionPose } from "./ICollisionMotionPose";

/**
 * The most a box grows, in metres. A part whose movement is unknown moves without
 * end, but a sort and a tree of boxes need finite sides. This is past any scene.
 */
const FARTHEST_GROWTH: number = 1e9;

/** Half a chord of padding covers rotation up to half a turn between endpoints. */
export function boundSweptCollision(
  a: ICollisionMotionPose,
  b: ICollisionMotionPose,
  moved: number,
): IAutoMovieSubjectBox {
  const grow: number = Math.min(moved / 2, FARTHEST_GROWTH);
  return {
    min: {
      x: Math.min(a.box.min.x, b.box.min.x) - grow,
      y: Math.min(a.box.min.y, b.box.min.y) - grow,
      z: Math.min(a.box.min.z, b.box.min.z) - grow,
    },
    max: {
      x: Math.max(a.box.max.x, b.box.max.x) + grow,
      y: Math.max(a.box.max.y, b.box.max.y) + grow,
      z: Math.max(a.box.max.z, b.box.max.z) + grow,
    },
  };
}
