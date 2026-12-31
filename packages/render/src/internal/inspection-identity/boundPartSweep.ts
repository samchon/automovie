import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { boundSweptCollision } from "../collision-inspection/boundSweptCollision";

/**
 * The box that a part keeps to between two instants.
 *
 * A straight line between two places stays in the box around both, so that box grown by the
 * straying holds every point. With an unknown straying the box grows by half of the displacement.
 * That holds for one even turn alone and only says where to look.
 *
 * @param moved Greatest displacement between the two instants, metres.
 * @param straying What the reader of the straying gives for the part.
 */
export function boundPartSweep(
  begin: ICollisionMotionPose,
  end: ICollisionMotionPose,
  moved: number,
  straying: number,
): IAutoMovieSubjectBox {
  const travel: number = straying === Infinity ? moved : 2 * straying;
  return begin === end && travel === 0
    ? end.box
    : boundSweptCollision(begin, end, travel);
}
