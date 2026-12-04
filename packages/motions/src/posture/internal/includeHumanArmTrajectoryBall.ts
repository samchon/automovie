import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanArmTrajectoryBox } from "./HumanArmTrajectoryBox";

/** Include the ball about one control point in the window's box. */
export function includeHumanArmTrajectoryBall(
  box: HumanArmTrajectoryBox,
  point: IAutoMovieVector3,
  radius: number,
): void {
  box.min.x = Math.min(box.min.x, point.x - radius);
  box.min.y = Math.min(box.min.y, point.y - radius);
  box.min.z = Math.min(box.min.z, point.z - radius);
  box.max.x = Math.max(box.max.x, point.x + radius);
  box.max.y = Math.max(box.max.y, point.y + radius);
  box.max.z = Math.max(box.max.z, point.z + radius);
}
