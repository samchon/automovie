import type { IAutoMovieJointPose } from "@automovie/interface";

import { SEATED_ANKLE_CROSS_ANGLES } from "../SEATED_ANKLE_CROSS_ANGLES";

export function angleTravel(
  a: IAutoMovieJointPose,
  b: IAutoMovieJointPose,
): number {
  return SEATED_ANKLE_CROSS_ANGLES.reduce(
    (total, angle) => total + Math.abs((a[angle] ?? 0) - (b[angle] ?? 0)),
    0,
  );
}
