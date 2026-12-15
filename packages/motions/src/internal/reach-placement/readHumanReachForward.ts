import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** The local +Z axis at a live heading. Adding the zero origin preserves
 * the world frame's positive zero at a negative zero heading. */
export function readHumanReachForward(yaw: number): IAutoMovieVector3 {
  const front: IAutoMovieVector3 = AutoMovieCoreVector3.fromHeading(yaw);
  front.x += 0;
  front.z += 0;
  return front;
}
